import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_COLLECTIONS, PRODUCTS, SAMPLE_DEMO_ORDER } from '../data/catalog';
import { OrderRecord, OrderStage, Product, StoreCollection } from '../types/store';
import { db, handleFirestoreError, OperationType } from './firebase';

export function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function sanitizeId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

// ── Collections ──────────────────────────────────────────────────────────────

export async function fetchCollections(): Promise<StoreCollection[]> {
  const path = 'collections';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        slug: String(data.slug ?? d.id),
        description: String(data.description ?? ''),
        sortOrder: Number(data.sortOrder ?? 0),
        visible: Boolean(data.visible ?? true),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCollection(col: StoreCollection): Promise<void> {
  const id = sanitizeId(col.id || col.slug || col.name);
  const path = `collections/${id}`;
  const slug = slugify(col.slug || col.name) || id;
  try {
    await setDoc(doc(db, 'collections', id), {
      name: col.name.trim().slice(0, 60),
      slug,
      description: col.description.trim().slice(0, 300),
      sortOrder: Number.isFinite(col.sortOrder) ? Math.max(0, Math.min(1000, col.sortOrder)) : 0,
      visible: Boolean(col.visible),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCollectionDoc(collectionId: string): Promise<void> {
  const path = `collections/${collectionId}`;
  try {
    await deleteDoc(doc(db, 'collections', collectionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ── Products ─────────────────────────────────────────────────────────────────

export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        slug: String(data.slug ?? d.id),
        collectionId: String(data.collectionId ?? ''),
        niche: String(data.niche ?? ''),
        title: String(data.title ?? ''),
        tagline: String(data.tagline ?? ''),
        description: String(data.description ?? ''),
        priceUsd: Number(data.priceUsd ?? 0),
        compareAtUsd: typeof data.compareAtUsd === 'number' ? data.compareAtUsd : undefined,
        image: String(data.image ?? ''),
        imageAlt: String(data.imageAlt ?? data.title ?? ''),
        highlight: data.highlight === 'Bestseller' || data.highlight === 'New' ? data.highlight : undefined,
        active: data.active !== false,
        rating: Number(data.rating ?? 4.9),
        reviewCount: Number(data.reviewCount ?? 0),
        variants: Array.isArray(data.variants)
          ? data.variants.map((v: Record<string, unknown>) => ({
              id: String(v.id ?? 'default'),
              name: String(v.name ?? 'Standard'),
              hex: String(v.hex ?? '#2F635E'),
              stock: Number(v.stock ?? 0),
            }))
          : [],
        dimensions: String(data.dimensions ?? ''),
        materials: String(data.materials ?? ''),
        care: String(data.care ?? ''),
        dispatchNote: String(data.dispatchNote ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProduct(product: Product): Promise<void> {
  const id = sanitizeId(product.id || product.slug || product.title);
  const path = `products/${id}`;
  const payload: Record<string, unknown> = {
    slug: slugify(product.slug || product.title) || id,
    collectionId: sanitizeId(product.collectionId),
    niche: product.niche.trim().slice(0, 60),
    title: product.title.trim().slice(0, 120),
    tagline: product.tagline.trim().slice(0, 200),
    description: product.description.trim().slice(0, 1500),
    priceUsd: Math.max(0, Math.min(100000, Number(product.priceUsd))),
    image: product.image.trim().slice(0, 600),
    imageAlt: (product.imageAlt.trim() || product.title.trim()).slice(0, 250),
    active: Boolean(product.active),
    rating: Math.max(0, Math.min(5, Number(product.rating || 4.9))),
    reviewCount: Math.max(0, Math.min(1000000, Math.floor(Number(product.reviewCount || 0)))),
    variants: product.variants.slice(0, 12).map((v) => ({
      id: sanitizeId(v.id || v.name) || 'default',
      name: v.name.trim().slice(0, 80) || 'Default',
      hex: v.hex.trim().slice(0, 20) || '#2F635E',
      stock: Math.max(0, Math.min(100000, Math.floor(Number(v.stock || 0)))),
    })),
    dimensions: product.dimensions.trim().slice(0, 400),
    materials: product.materials.trim().slice(0, 400),
    care: product.care.trim().slice(0, 400),
    dispatchNote: product.dispatchNote.trim().slice(0, 400),
    updatedAt: serverTimestamp(),
  };

  if (typeof product.compareAtUsd === 'number' && product.compareAtUsd > 0) {
    payload.compareAtUsd = Math.min(100000, product.compareAtUsd);
  } else {
    payload.compareAtUsd = null;
  }

  if (product.highlight === 'Bestseller' || product.highlight === 'New') {
    payload.highlight = product.highlight;
  } else {
    payload.highlight = null;
  }

  try {
    await setDoc(doc(db, 'products', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ── Orders ───────────────────────────────────────────────────────────────────

function mapOrderDoc(id: string, data: Record<string, unknown>): OrderRecord {
  return {
    id: String(data.id ?? id),
    createdAt: String(data.createdAt ?? ''),
    createdAtMs: Number(data.createdAtMs ?? 0),
    customerName: String(data.customerName ?? ''),
    customerEmail: String(data.customerEmail ?? ''),
    address: String(data.address ?? ''),
    city: String(data.city ?? ''),
    postalCode: String(data.postalCode ?? ''),
    country: String(data.country ?? ''),
    regionCode: (data.regionCode as OrderRecord['regionCode']) ?? 'NA',
    regionLabel: String(data.regionLabel ?? ''),
    shippingSpeed: data.shippingSpeed === 'express' ? 'express' : 'standard',
    estimatedWindow: String(data.estimatedWindow ?? ''),
    paymentMethod: data.paymentMethod === 'cod' ? 'cod' : 'card',
    currencyCode: (data.currencyCode as OrderRecord['currencyCode']) ?? 'USD',
    items: Array.isArray(data.items)
      ? data.items.map((item: Record<string, unknown>) => ({
          productId: String(item.productId ?? ''),
          title: String(item.title ?? ''),
          variantName: String(item.variantName ?? ''),
          image: String(item.image ?? ''),
          quantity: Number(item.quantity ?? 1),
          unitPriceFormatted: String(item.unitPriceFormatted ?? ''),
          lineTotalFormatted: String(item.lineTotalFormatted ?? ''),
        }))
      : [],
    subtotalFormatted: String(data.subtotalFormatted ?? ''),
    discountFormatted: typeof data.discountFormatted === 'string' ? data.discountFormatted : undefined,
    promoCode: typeof data.promoCode === 'string' ? data.promoCode : undefined,
    shippingFormatted: String(data.shippingFormatted ?? ''),
    totalFormatted: String(data.totalFormatted ?? ''),
    stage: (Number(data.stage ?? 0) as OrderStage),
    carrierName: String(data.carrierName ?? ''),
    trackingNumber: String(data.trackingNumber ?? ''),
  };
}

export async function createOrderDoc(order: OrderRecord): Promise<void> {
  const path = `orders/${order.id}`;
  const payload: Record<string, unknown> = {
    id: order.id,
    createdAt: order.createdAt.slice(0, 40),
    createdAtMs: order.createdAtMs || Date.now(),
    customerName: order.customerName.slice(0, 120),
    customerEmail: order.customerEmail.slice(0, 160),
    address: order.address.slice(0, 240),
    city: order.city.slice(0, 100),
    postalCode: order.postalCode.slice(0, 30),
    country: order.country.slice(0, 80),
    regionCode: order.regionCode,
    regionLabel: order.regionLabel.slice(0, 60),
    shippingSpeed: order.shippingSpeed,
    estimatedWindow: order.estimatedWindow.slice(0, 80),
    paymentMethod: order.paymentMethod,
    currencyCode: order.currencyCode,
    items: order.items.slice(0, 50).map((item) => ({
      productId: sanitizeId(item.productId),
      title: item.title.slice(0, 120),
      variantName: item.variantName.slice(0, 80),
      image: item.image.slice(0, 600),
      quantity: Math.max(1, Math.min(100, Math.floor(item.quantity))),
      unitPriceFormatted: item.unitPriceFormatted.slice(0, 40),
      lineTotalFormatted: item.lineTotalFormatted.slice(0, 40),
    })),
    subtotalFormatted: order.subtotalFormatted.slice(0, 40),
    shippingFormatted: order.shippingFormatted.slice(0, 40),
    totalFormatted: order.totalFormatted.slice(0, 40),
    stage: order.stage,
    carrierName: order.carrierName.slice(0, 80),
    trackingNumber: order.trackingNumber.slice(0, 80),
    updatedAt: serverTimestamp(),
  };

  if (order.discountFormatted) payload.discountFormatted = order.discountFormatted.slice(0, 40);
  if (order.promoCode) payload.promoCode = order.promoCode.slice(0, 32);

  try {
    await setDoc(doc(db, 'orders', order.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOrderById(orderId: string): Promise<OrderRecord | null> {
  const normalized = orderId.trim().toUpperCase();
  if (!normalized || !/^[a-zA-Z0-9_-]+$/.test(normalized)) return null;
  const path = `orders/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'orders', normalized));
    if (!snap.exists()) return null;
    return mapOrderDoc(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllOrders(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAtMs', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapOrderDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderFulfillment(
  orderId: string,
  updates: {
    stage: OrderStage;
    carrierName: string;
    trackingNumber: string;
    estimatedWindow: string;
  }
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      stage: updates.stage,
      carrierName: updates.carrierName.trim().slice(0, 80),
      trackingNumber: updates.trackingNumber.trim().slice(0, 80),
      estimatedWindow: updates.estimatedWindow.trim().slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderDoc(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ── Admin Verification & Starter Seeding ─────────────────────────────────────

export async function checkAdminMembership(uid: string): Promise<boolean> {
  const path = `adminUsers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'adminUsers', uid));
    return snap.exists() && snap.data().role === 'admin';
  } catch (error) {
    // Expected when non-admin or unverified checks membership
    console.warn('Admin check notice:', path, error);
    return false;
  }
}

export async function registerBootstrapAdmin(uid: string, email: string): Promise<void> {
  const path = `adminUsers/${uid}`;
  try {
    await setDoc(doc(db, 'adminUsers', uid), {
      email: email.slice(0, 160),
      role: 'admin',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replaceCatalogWith20Products(): Promise<void> {
  try {
    const newCollectionIds = new Set(INITIAL_COLLECTIONS.map((c) => c.id));
    const newProductIds = new Set(PRODUCTS.map((p) => p.id));

    // Step 1: Write all 5 new collections FIRST so Firestore rules exists() passes for products
    const colBatch = writeBatch(db);
    for (const col of INITIAL_COLLECTIONS) {
      colBatch.set(doc(db, 'collections', col.id), {
        name: col.name,
        slug: col.slug,
        description: col.description,
        sortOrder: col.sortOrder,
        visible: col.visible,
        updatedAt: serverTimestamp(),
      });
    }
    await colBatch.commit();

    // Step 2: Delete obsolete products and write all 20 new products
    const existingProdSnap = await getDocs(query(collection(db, 'products'), limit(100)));
    const prodBatch = writeBatch(db);
    for (const oldDoc of existingProdSnap.docs) {
      if (!newProductIds.has(oldDoc.id)) {
        prodBatch.delete(doc(db, 'products', oldDoc.id));
      }
    }
    for (const prod of PRODUCTS) {
      const payload: Record<string, unknown> = {
        slug: prod.slug,
        collectionId: prod.collectionId,
        niche: prod.niche,
        title: prod.title,
        tagline: prod.tagline,
        description: prod.description,
        priceUsd: prod.priceUsd,
        image: prod.image,
        imageAlt: prod.imageAlt,
        active: true,
        rating: prod.rating,
        reviewCount: prod.reviewCount,
        variants: prod.variants,
        dimensions: prod.dimensions,
        materials: prod.materials,
        care: prod.care,
        dispatchNote: prod.dispatchNote,
        updatedAt: serverTimestamp(),
      };
      if (prod.compareAtUsd) payload.compareAtUsd = prod.compareAtUsd;
      if (prod.highlight) payload.highlight = prod.highlight;
      prodBatch.set(doc(db, 'products', prod.id), payload);
    }
    await prodBatch.commit();

    // Step 3: Remove any obsolete legacy collections no longer referenced
    const existingColSnap = await getDocs(query(collection(db, 'collections'), limit(100)));
    const cleanupBatch = writeBatch(db);
    let deletes = 0;
    for (const oldCol of existingColSnap.docs) {
      if (!newCollectionIds.has(oldCol.id)) {
        cleanupBatch.delete(doc(db, 'collections', oldCol.id));
        deletes += 1;
      }
    }
    // Seed sample order AS-1042 only if not already present (preserves existing real orders)
    const sampleOrderSnap = await getDoc(doc(db, 'orders', SAMPLE_DEMO_ORDER.id));
    if (!sampleOrderSnap.exists()) {
      cleanupBatch.set(doc(db, 'orders', SAMPLE_DEMO_ORDER.id), {
        ...SAMPLE_DEMO_ORDER,
        updatedAt: serverTimestamp(),
      });
      deletes += 1;
    }
    if (deletes > 0) {
      await cleanupBatch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'replaceCatalogWith20Products');
  }
}

export async function seedStarterCatalog(): Promise<void> {
  return replaceCatalogWith20Products();
}
