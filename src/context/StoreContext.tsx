import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BUNDLE_PRODUCT_IDS,
  CURRENCIES,
  INITIAL_COLLECTIONS,
  INITIAL_REVIEWS,
  PRODUCTS as FALLBACK_PRODUCTS,
  PROMO_CODES,
  SAMPLE_DEMO_ORDER,
  SHIPPING_REGIONS,
} from '../data/catalog';
import {
  createOrderDoc,
  fetchCollections,
  fetchOrderById,
  fetchProducts,
} from '../lib/firestoreStore';
import {
  CartItem,
  CurrencyCode,
  InfoModalKey,
  NicheFilter,
  OrderRecord,
  PaymentMethod,
  Product,
  Review,
  ShippingRegionCode,
  ShippingSpeed,
  SortOption,
  StoreCollection,
  ToastMessage,
} from '../types/store';

const STORAGE_KEY = 'alder_and_still_state_v1';

interface PersistedState {
  currency: CurrencyCode;
  region: ShippingRegionCode;
  shippingSpeed: ShippingSpeed;
  cart: CartItem[];
  wishlist: string[];
  orders: OrderRecord[];
  customReviews: Review[];
  promoCode: string | null;
  newsletterEmail: string | null;
}

const DEFAULT_PERSISTED: PersistedState = {
  currency: 'USD',
  region: 'NA',
  shippingSpeed: 'standard',
  cart: [],
  wishlist: [],
  orders: [SAMPLE_DEMO_ORDER],
  customReviews: [],
  promoCode: null,
  newsletterEmail: null,
};

function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const existingOrders =
      Array.isArray(parsed.orders) && parsed.orders.length > 0
        ? parsed.orders
        : [SAMPLE_DEMO_ORDER];
    const hasDemo = existingOrders.some((o) => o.id === SAMPLE_DEMO_ORDER.id);
    return {
      currency: parsed.currency && CURRENCIES[parsed.currency] ? parsed.currency : 'USD',
      region: parsed.region && SHIPPING_REGIONS[parsed.region] ? parsed.region : 'NA',
      shippingSpeed: parsed.shippingSpeed === 'express' ? 'express' : 'standard',
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      orders: hasDemo ? existingOrders : [...existingOrders, SAMPLE_DEMO_ORDER],
      customReviews: Array.isArray(parsed.customReviews) ? parsed.customReviews : [],
      promoCode: typeof parsed.promoCode === 'string' ? parsed.promoCode : null,
      newsletterEmail: typeof parsed.newsletterEmail === 'string' ? parsed.newsletterEmail : null,
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

export interface CheckoutFormInput {
  customerName: string;
  customerEmail: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  paymentMethod: PaymentMethod;
}

interface StoreContextValue {
  collections: StoreCollection[];
  products: Product[];
  catalogLoading: boolean;
  refreshStorefrontCatalog: () => Promise<void>;

  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  region: ShippingRegionCode;
  setRegion: (code: ShippingRegionCode) => void;
  shippingSpeed: ShippingSpeed;
  setShippingSpeed: (speed: ShippingSpeed) => void;
  formatPrice: (usdAmount: number) => string;
  formatExactInCurrency: (usdAmount: number, code: CurrencyCode) => string;

  nicheFilter: NicheFilter;
  setNicheFilter: (niche: NicheFilter) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;

  cart: CartItem[];
  cartItemCount: number;
  subtotalUsd: number;
  discountUsd: number;
  shippingUsd: number;
  totalUsd: number;
  freeShippingRemainingUsd: number;
  freeShippingProgress: number;
  promoCode: string | null;
  promoLabel: string | null;
  applyPromoCode: (rawCode: string) => { ok: boolean; message: string };
  clearPromoCode: () => void;

  addToCart: (productId: string, variantId: string, quantity?: number, silent?: boolean) => void;
  addStarterBundle: () => void;
  updateCartQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  orders: OrderRecord[];
  placeOrder: (input: CheckoutFormInput) => Promise<OrderRecord>;
  findOrder: (orderId: string) => OrderRecord | undefined;
  lookupOrderLive: (orderId: string) => Promise<OrderRecord | null>;

  getReviewsForProduct: (productId: string) => Review[];
  addReview: (productId: string, review: Omit<Review, 'id' | 'productId' | 'date'>) => void;

  newsletterEmail: string | null;
  subscribeNewsletter: (email: string) => void;

  announcementDismissed: boolean;
  dismissAnnouncement: () => void;

  selectedProductId: string | null;
  openProductModal: (productId: string) => void;
  closeProductModal: () => void;

  cartDrawerOpen: boolean;
  cartDrawerStep: 'bag' | 'checkout';
  openCartDrawer: (step?: 'bag' | 'checkout') => void;
  setCartDrawerStep: (step: 'bag' | 'checkout') => void;
  closeCartDrawer: () => void;

  wishlistDrawerOpen: boolean;
  openWishlistDrawer: () => void;
  closeWishlistDrawer: () => void;

  trackOrderDrawerOpen: boolean;
  trackedOrderPrefill: string;
  openTrackOrderDrawer: (orderId?: string) => void;
  closeTrackOrderDrawer: () => void;

  confirmedOrder: OrderRecord | null;
  closeConfirmedOrder: () => void;

  infoModal: InfoModalKey;
  openInfoModal: (key: Exclude<InfoModalKey, null>) => void;
  closeInfoModal: () => void;

  toasts: ToastMessage[];
  pushToast: (text: string) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(() => loadPersistedState());
  const [collections, setCollections] = useState<StoreCollection[]>(INITIAL_COLLECTIONS);
  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [nicheFilter, setNicheFilter] = useState<NicheFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [cartDrawerStep, setCartDrawerStep] = useState<'bag' | 'checkout'>('bag');
  const [wishlistDrawerOpen, setWishlistDrawerOpen] = useState(false);
  const [trackOrderDrawerOpen, setTrackOrderDrawerOpen] = useState(false);
  const [trackedOrderPrefill, setTrackedOrderPrefill] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [infoModal, setInfoModal] = useState<InfoModalKey>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const refreshStorefrontCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [remoteCols, remoteProds] = await Promise.all([
        fetchCollections(),
        fetchProducts(),
      ]);

      if (remoteCols.length > 0) {
        setCollections(remoteCols.filter((c) => c.visible));
      } else {
        setCollections(INITIAL_COLLECTIONS);
      }

      if (remoteProds.length > 0) {
        const visibleColIds = new Set(
          (remoteCols.length > 0 ? remoteCols : INITIAL_COLLECTIONS)
            .filter((c) => c.visible)
            .map((c) => c.id)
        );
        setProducts(
          remoteProds.filter(
            (p) => p.active && (visibleColIds.size === 0 || visibleColIds.has(p.collectionId))
          )
        );
      } else {
        setProducts(FALLBACK_PRODUCTS);
      }
    } catch {
      // Keep bundled catalog gracefully if Firestore is temporarily unreachable
      setCollections(INITIAL_COLLECTIONS);
      setProducts(FALLBACK_PRODUCTS);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefrontCatalog();
  }, [refreshStorefrontCatalog]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [persisted]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (infoModal) setInfoModal(null);
      else if (confirmedOrder) setConfirmedOrder(null);
      else if (selectedProductId) setSelectedProductId(null);
      else if (cartDrawerOpen) setCartDrawerOpen(false);
      else if (wishlistDrawerOpen) setWishlistDrawerOpen(false);
      else if (trackOrderDrawerOpen) setTrackOrderDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    infoModal,
    confirmedOrder,
    selectedProductId,
    cartDrawerOpen,
    wishlistDrawerOpen,
    trackOrderDrawerOpen,
  ]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const formatExactInCurrency = useCallback((usdAmount: number, code: CurrencyCode) => {
    const cfg = CURRENCIES[code];
    const converted = usdAmount * cfg.rate;
    const formattedNumber = converted.toLocaleString(undefined, {
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
    });
    return `${cfg.symbol}${formattedNumber}`;
  }, []);

  const formatPrice = useCallback(
    (usdAmount: number) => formatExactInCurrency(usdAmount, persisted.currency),
    [formatExactInCurrency, persisted.currency]
  );

  const setCurrency = useCallback(
    (code: CurrencyCode) => {
      setPersisted((prev) => ({ ...prev, currency: code }));
      pushToast(`Prices updated to ${code}`);
    },
    [pushToast]
  );

  const setRegion = useCallback((code: ShippingRegionCode) => {
    setPersisted((prev) => ({ ...prev, region: code }));
  }, []);

  const setShippingSpeed = useCallback((speed: ShippingSpeed) => {
    setPersisted((prev) => ({ ...prev, shippingSpeed: speed }));
  }, []);

  const cartItemCount = useMemo(
    () => persisted.cart.reduce((sum, item) => sum + item.quantity, 0),
    [persisted.cart]
  );

  const subtotalUsd = useMemo(() => {
    return persisted.cart.reduce((sum, item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? sum + product.priceUsd * item.quantity : sum;
    }, 0);
  }, [persisted.cart, products]);

  const promoMeta = persisted.promoCode ? PROMO_CODES[persisted.promoCode] : undefined;
  const discountUsd = promoMeta ? subtotalUsd * promoMeta.discountRate : 0;
  const discountedSubtotalUsd = Math.max(0, subtotalUsd - discountUsd);

  const regionCfg = SHIPPING_REGIONS[persisted.region];
  const freeShippingRemainingUsd = Math.max(0, regionCfg.freeThresholdUsd - discountedSubtotalUsd);
  const freeShippingProgress = Math.min(100, (discountedSubtotalUsd / regionCfg.freeThresholdUsd) * 100);

  const shippingUsd = useMemo(() => {
    if (persisted.cart.length === 0) return 0;
    if (persisted.shippingSpeed === 'express') return regionCfg.expressUsd;
    return discountedSubtotalUsd >= regionCfg.freeThresholdUsd ? 0 : regionCfg.standardUsd;
  }, [persisted.cart.length, persisted.shippingSpeed, regionCfg, discountedSubtotalUsd]);

  const totalUsd = discountedSubtotalUsd + shippingUsd;

  const applyPromoCode = useCallback(
    (rawCode: string) => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) {
        return { ok: false, message: 'Enter a promo code to apply.' };
      }
      if (!PROMO_CODES[normalized]) {
        return { ok: false, message: 'Code not recognized. Try WELCOME10 for 10% off.' };
      }
      setPersisted((prev) => ({ ...prev, promoCode: normalized }));
      pushToast(`Applied ${normalized}`);
      return { ok: true, message: `${PROMO_CODES[normalized].label} applied.` };
    },
    [pushToast]
  );

  const clearPromoCode = useCallback(() => {
    setPersisted((prev) => ({ ...prev, promoCode: null }));
  }, []);

  const addToCart = useCallback(
    (productId: string, variantId: string, quantity = 1, silent = false) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const variant = product.variants.find((v) => v.id === variantId) || product.variants[0];
      if (!variant) return;

      setPersisted((prev) => {
        const existingIndex = prev.cart.findIndex(
          (i) => i.productId === productId && i.variantId === variant.id
        );
        if (existingIndex >= 0) {
          const next = [...prev.cart];
          next[existingIndex] = {
            ...next[existingIndex],
            quantity: Math.min(Math.max(1, variant.stock), next[existingIndex].quantity + quantity),
          };
          return { ...prev, cart: next };
        }
        return {
          ...prev,
          cart: [
            ...prev.cart,
            {
              productId,
              variantId: variant.id,
              quantity: Math.min(Math.max(1, variant.stock), quantity),
            },
          ],
        };
      });

      if (!silent) {
        pushToast(`Added ${product.title} to bag`);
      }
    },
    [products, pushToast]
  );

  const addStarterBundle = useCallback(() => {
    const available = BUNDLE_PRODUCT_IDS
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));

    const targets = available.length >= 2 ? available : products.slice(0, 3);
    if (targets.length === 0) return;

    setPersisted((prev) => {
      const nextCart = [...prev.cart];
      for (const product of targets) {
        const variantId = product.variants[0]?.id ?? 'default';
        const existingIdx = nextCart.findIndex(
          (i) => i.productId === product.id && i.variantId === variantId
        );
        if (existingIdx >= 0) {
          nextCart[existingIdx] = {
            ...nextCart[existingIdx],
            quantity: nextCart[existingIdx].quantity + 1,
          };
        } else {
          nextCart.push({ productId: product.id, variantId, quantity: 1 });
        }
      }
      return {
        ...prev,
        cart: nextCart,
        promoCode: 'ALDERSET12',
      };
    });

    pushToast('Added 3-piece Calm Home Set with 12% savings');
    setCartDrawerStep('bag');
    setCartDrawerOpen(true);
  }, [products, pushToast]);

  const updateCartQuantity = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      setPersisted((prev) => {
        if (quantity <= 0) {
          return {
            ...prev,
            cart: prev.cart.filter((i) => !(i.productId === productId && i.variantId === variantId)),
          };
        }
        const product = products.find((p) => p.id === productId);
        const variant = product?.variants.find((v) => v.id === variantId);
        const maxStock = variant?.stock ?? 20;
        return {
          ...prev,
          cart: prev.cart.map((i) =>
            i.productId === productId && i.variantId === variantId
              ? { ...i, quantity: Math.min(Math.max(1, maxStock), quantity) }
              : i
          ),
        };
      });
    },
    [products]
  );

  const removeFromCart = useCallback(
    (productId: string, variantId: string) => {
      setPersisted((prev) => ({
        ...prev,
        cart: prev.cart.filter((i) => !(i.productId === productId && i.variantId === variantId)),
      }));
      pushToast('Removed item from bag');
    },
    [pushToast]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = products.find((p) => p.id === productId);
      setPersisted((prev) => {
        const exists = prev.wishlist.includes(productId);
        const nextWishlist = exists
          ? prev.wishlist.filter((id) => id !== productId)
          : [...prev.wishlist, productId];
        if (product) {
          pushToast(
            exists
              ? `Removed ${product.title} from wishlist`
              : `Saved ${product.title} to wishlist`
          );
        }
        return { ...prev, wishlist: nextWishlist };
      });
    },
    [products, pushToast]
  );

  const isWishlisted = useCallback(
    (productId: string) => persisted.wishlist.includes(productId),
    [persisted.wishlist]
  );

  const placeOrder = useCallback(
    async (input: CheckoutFormInput): Promise<OrderRecord> => {
      const codeNum = 2000 + Math.floor(Math.random() * 6999);
      const orderId = `AS-${codeNum}`;
      const now = Date.now();
      const createdAt = new Date(now).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      const items = persisted.cart
        .map((item) => {
          const product = products.find((p) => p.id === item.productId);
          if (!product) return null;
          const variant =
            product.variants.find((v) => v.id === item.variantId) || product.variants[0];
          return {
            productId: product.id,
            title: product.title,
            variantName: variant?.name ?? 'Standard',
            image: product.image,
            quantity: item.quantity,
            unitPriceFormatted: formatExactInCurrency(product.priceUsd, persisted.currency),
            lineTotalFormatted: formatExactInCurrency(
              product.priceUsd * item.quantity,
              persisted.currency
            ),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const newOrder: OrderRecord = {
        id: orderId,
        createdAt,
        createdAtMs: now,
        customerName: input.customerName.trim(),
        customerEmail: input.customerEmail.trim(),
        address: input.address.trim(),
        city: input.city.trim(),
        postalCode: input.postalCode.trim(),
        country: input.country.trim(),
        regionCode: persisted.region,
        regionLabel: regionCfg.label,
        shippingSpeed: persisted.shippingSpeed,
        estimatedWindow:
          persisted.shippingSpeed === 'express' ? regionCfg.expressDays : regionCfg.standardDays,
        paymentMethod: input.paymentMethod,
        currencyCode: persisted.currency,
        items,
        subtotalFormatted: formatExactInCurrency(subtotalUsd, persisted.currency),
        discountFormatted:
          discountUsd > 0 ? `-${formatExactInCurrency(discountUsd, persisted.currency)}` : undefined,
        promoCode: persisted.promoCode ?? undefined,
        shippingFormatted:
          shippingUsd === 0 ? 'Free' : formatExactInCurrency(shippingUsd, persisted.currency),
        totalFormatted: formatExactInCurrency(totalUsd, persisted.currency),
        stage: 0,
        carrierName:
          persisted.shippingSpeed === 'express' ? 'DHL Express Priority' : 'Alder Global Tracked',
        trackingNumber: `ASGL-${codeNum}${persisted.region}`,
      };

      // Save to Firestore for real-time admin dashboard sync
      try {
        await createOrderDoc(newOrder);
      } catch (err) {
        console.error('Could not sync order to Firestore:', err);
        pushToast('Saved locally — cloud sync temporarily unavailable');
      }

      setPersisted((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        cart: [],
        promoCode: null,
      }));
      setCartDrawerOpen(false);
      setCartDrawerStep('bag');
      setConfirmedOrder(newOrder);
      pushToast(`Order ${orderId} confirmed`);
      return newOrder;
    },
    [
      persisted.cart,
      persisted.region,
      persisted.shippingSpeed,
      persisted.currency,
      persisted.promoCode,
      products,
      regionCfg,
      subtotalUsd,
      discountUsd,
      shippingUsd,
      totalUsd,
      formatExactInCurrency,
      pushToast,
    ]
  );

  const findOrder = useCallback(
    (orderId: string) => {
      const normalized = orderId.trim().toUpperCase();
      return persisted.orders.find((o) => o.id.toUpperCase() === normalized);
    },
    [persisted.orders]
  );

  const lookupOrderLive = useCallback(
    async (orderId: string): Promise<OrderRecord | null> => {
      const normalized = orderId.trim().toUpperCase();
      if (!normalized) return null;
      try {
        const remote = await fetchOrderById(normalized);
        if (remote) {
          setPersisted((prev) => {
            const exists = prev.orders.some((o) => o.id === remote.id);
            return {
              ...prev,
              orders: exists
                ? prev.orders.map((o) => (o.id === remote.id ? remote : o))
                : [remote, ...prev.orders],
            };
          });
          return remote;
        }
      } catch {
        // Fallback to local order cache if lookup fails
      }
      return findOrder(normalized) ?? null;
    },
    [findOrder]
  );

  const getReviewsForProduct = useCallback(
    (productId: string) => {
      const custom = persisted.customReviews.filter((r) => r.productId === productId);
      const base = INITIAL_REVIEWS.filter((r) => r.productId === productId);
      return [...custom, ...base];
    },
    [persisted.customReviews]
  );

  const addReview = useCallback(
    (productId: string, review: Omit<Review, 'id' | 'productId' | 'date'>) => {
      const dateStr = new Date().toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      });
      const next: Review = {
        ...review,
        id: `rev-${Date.now()}`,
        productId,
        date: dateStr,
      };
      setPersisted((prev) => ({
        ...prev,
        customReviews: [next, ...prev.customReviews],
      }));
      pushToast('Thank you for sharing your review');
    },
    [pushToast]
  );

  const subscribeNewsletter = useCallback(
    (email: string) => {
      setPersisted((prev) => ({ ...prev, newsletterEmail: email.trim() }));
      pushToast('Subscribed to Alder & Still letters');
    },
    [pushToast]
  );

  const openCartDrawer = useCallback((step: 'bag' | 'checkout' = 'bag') => {
    setCartDrawerStep(step);
    setWishlistDrawerOpen(false);
    setTrackOrderDrawerOpen(false);
    setCartDrawerOpen(true);
  }, []);

  const openWishlistDrawer = useCallback(() => {
    setCartDrawerOpen(false);
    setTrackOrderDrawerOpen(false);
    setWishlistDrawerOpen(true);
  }, []);

  const openTrackOrderDrawer = useCallback((orderId = '') => {
    setCartDrawerOpen(false);
    setWishlistDrawerOpen(false);
    setTrackedOrderPrefill(orderId);
    setTrackOrderDrawerOpen(true);
  }, []);

  const value: StoreContextValue = {
    collections,
    products,
    catalogLoading,
    refreshStorefrontCatalog,

    currency: persisted.currency,
    setCurrency,
    region: persisted.region,
    setRegion,
    shippingSpeed: persisted.shippingSpeed,
    setShippingSpeed,
    formatPrice,
    formatExactInCurrency,

    nicheFilter,
    setNicheFilter,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,

    cart: persisted.cart,
    cartItemCount,
    subtotalUsd,
    discountUsd,
    shippingUsd,
    totalUsd,
    freeShippingRemainingUsd,
    freeShippingProgress,
    promoCode: persisted.promoCode,
    promoLabel: promoMeta?.label ?? null,
    applyPromoCode,
    clearPromoCode,

    addToCart,
    addStarterBundle,
    updateCartQuantity,
    removeFromCart,

    wishlist: persisted.wishlist,
    toggleWishlist,
    isWishlisted,

    orders: persisted.orders,
    placeOrder,
    findOrder,
    lookupOrderLive,

    getReviewsForProduct,
    addReview,

    newsletterEmail: persisted.newsletterEmail,
    subscribeNewsletter,

    announcementDismissed,
    dismissAnnouncement: () => setAnnouncementDismissed(true),

    selectedProductId,
    openProductModal: (id) => setSelectedProductId(id),
    closeProductModal: () => setSelectedProductId(null),

    cartDrawerOpen,
    cartDrawerStep,
    openCartDrawer,
    setCartDrawerStep,
    closeCartDrawer: () => setCartDrawerOpen(false),

    wishlistDrawerOpen,
    openWishlistDrawer,
    closeWishlistDrawer: () => setWishlistDrawerOpen(false),

    trackOrderDrawerOpen,
    trackedOrderPrefill,
    openTrackOrderDrawer,
    closeTrackOrderDrawer: () => setTrackOrderDrawerOpen(false),

    confirmedOrder,
    closeConfirmedOrder: () => setConfirmedOrder(null),

    infoModal,
    openInfoModal: (key) => setInfoModal(key),
    closeInfoModal: () => setInfoModal(null),

    toasts,
    pushToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
