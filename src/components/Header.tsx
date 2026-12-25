import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { CURRENCY_LIST, SHIPPING_REGIONS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CurrencyCode, InfoModalKey, NicheFilter } from '../types/store';

interface HeaderProps {
  onFocusSearch: () => void;
  onNavigateHome: (niche?: NicheFilter, scrollTarget?: 'top' | 'collection') => void;
  onNavigateProduct: (slug: string) => void;
}

type DrawerSubmenu =
  | { kind: 'root' }
  | { kind: 'collection'; collectionId: string; collectionName: string }
  | { kind: 'care' };

export function Header({ onFocusSearch, onNavigateHome, onNavigateProduct }: HeaderProps) {
  const {
    collections,
    products,
    currency,
    setCurrency,
    region,
    formatPrice,
    cartItemCount,
    wishlist,
    nicheFilter,
    openCartDrawer,
    openWishlistDrawer,
    openTrackOrderDrawer,
    openInfoModal,
    announcementDismissed,
    dismissAnnouncement,
  } = useStore();

  const navItems: Array<{ label: string; niche?: NicheFilter; action?: 'track' }> = [
    { label: 'Shop All', niche: 'All' },
    ...collections.slice(0, 3).map((c) => ({
      label: c.name,
      niche: c.name,
    })),
    { label: 'Track Order', action: 'track' },
  ];

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [submenu, setSubmenu] = useState<DrawerSubmenu>({ kind: 'root' });
  const regionCfg = SHIPPING_REGIONS[region];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setSubmenu({ kind: 'root' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const closeMenu = () => {
    setMobileMenuOpen(false);
    setSubmenu({ kind: 'root' });
  };

  const handleNavClick = (item: (typeof navItems)[number]) => {
    closeMenu();
    if (item.action === 'track') {
      openTrackOrderDrawer();
      return;
    }
    if (item.niche) {
      onNavigateHome(item.niche, 'collection');
    }
  };

  const handleOpenInfo = (key: Exclude<InfoModalKey, null>) => {
    closeMenu();
    openInfoModal(key);
  };

  const activeCollectionProducts =
    submenu.kind === 'collection'
      ? products.filter((p) => p.collectionId === submenu.collectionId)
      : [];

  return (
    <>
      {!announcementDismissed && (
        <div className="bg-espresso text-pearl text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
            <p className="truncate">
              Free tracked shipping to {regionCfg.label} on orders over{' '}
              <span className="tabular-nums font-medium">
                {formatPrice(regionCfg.freeThresholdUsd)}
              </span>{' '}
              · Code <span className="font-medium tracking-wide">WELCOME10</span> for 10% off
            </p>
            <div className="flex items-center gap-3 shrink-0">
              <label className="hidden sm:flex items-center gap-1.5 cursor-pointer">
                <Globe className="w-3.5 h-3.5 text-pearl/70" aria-hidden="true" />
                <span className="sr-only">Select currency</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="bg-transparent text-pearl text-xs font-medium cursor-pointer border-0 pr-1 focus-visible:outline-pearl"
                >
                  {CURRENCY_LIST.map((c) => (
                    <option key={c.code} value={c.code} className="text-espresso bg-surface">
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={dismissAnnouncement}
                aria-label="Dismiss announcement"
                className="p-1 text-pearl/70 hover:text-pearl transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-pearl/95 backdrop-blur-sm border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Hamburger (non-desktop) + Brand Wordmark */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSubmenu({ kind: 'root' });
                setMobileMenuOpen(true);
              }}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden -ml-2 p-2 text-espresso hover:text-teal-brand transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                closeMenu();
                onNavigateHome('All', 'top');
              }}
              className="font-display text-xl sm:text-2xl font-medium tracking-tight text-espresso whitespace-nowrap shrink-0 cursor-pointer"
            >
              Alder &amp; Still
            </button>
          </div>

          {/* Zone 2: Single-line Nav Links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-espresso-muted"
          >
            {navItems.map((item) => {
              const isActive = item.niche && item.niche === nicheFilter && item.niche !== 'All';
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-espresso after:absolute after:bottom-0 after:left-0 after:h-px after:bg-teal-brand after:transition-transform after:duration-200 after:origin-left ${
                    isActive
                      ? 'text-espresso after:w-full after:scale-x-100'
                      : 'after:w-full after:scale-x-0 hover:after:scale-x-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Action Cluster */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onFocusSearch}
              aria-label="Search products"
              className="p-2 sm:p-2.5 text-espresso-muted hover:text-espresso transition-colors cursor-pointer rounded-md"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={openWishlistDrawer}
              aria-label={`Wishlist (${wishlist.length} saved)`}
              className="relative p-2 sm:p-2.5 text-espresso-muted hover:text-espresso transition-colors cursor-pointer rounded-md flex items-center gap-1"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlist.length > 0 && (
                <span className="text-[11px] font-semibold tabular-nums text-teal-brand">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => openCartDrawer('bag')}
              className="ml-0.5 sm:ml-1 inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-md bg-teal-brand text-white text-xs sm:text-sm font-medium hover:bg-teal-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Bag</span>
              <span className="tabular-nums">({cartItemCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Left Slide-In Navigation Drawer (Mobile & Tablet) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-espresso/45 backdrop-blur-[1px] animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation menu"
          onClick={closeMenu}
        >
          <div
            className="w-[84%] max-w-[360px] h-full bg-surface flex flex-col shadow-2xl animate-slide-in-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Solid Brand Top Bar */}
            <div className="h-14 px-5 bg-teal-brand text-white flex items-center justify-between shrink-0">
              {submenu.kind === 'root' ? (
                <span className="text-base font-semibold tracking-wide">Menu</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setSubmenu({ kind: 'root' })}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-wide text-white hover:text-white/85 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{submenu.kind === 'collection' ? submenu.collectionName : 'Customer Care'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close navigation menu"
                className="-mr-2 p-2 text-white hover:text-white/80 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={2} />
              </button>
            </div>

            {/* Scrollable Uppercase Hairline-Divided Navigation Rows */}
            <div className="flex-1 overflow-y-auto px-5 py-2">
              {submenu.kind === 'root' && (
                <nav aria-label="Mobile navigation">
                  <ul className="divide-y divide-line border-b border-line">
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          closeMenu();
                          onNavigateHome('All', 'collection');
                        }}
                        className="w-full py-4 flex items-center justify-between text-left text-[13px] font-semibold uppercase tracking-[0.06em] text-espresso hover:text-teal-brand transition-colors cursor-pointer"
                      >
                        <span>Shop All</span>
                      </button>
                    </li>

                    {collections.map((col) => (
                      <li key={col.id}>
                        <button
                          type="button"
                          onClick={() =>
                            setSubmenu({
                              kind: 'collection',
                              collectionId: col.id,
                              collectionName: col.name,
                            })
                          }
                          className="w-full py-4 flex items-center justify-between text-left text-[13px] font-semibold uppercase tracking-[0.06em] text-espresso hover:text-teal-brand transition-colors cursor-pointer"
                        >
                          <span>{col.name}</span>
                          <ChevronRight className="w-4 h-4 text-espresso-muted shrink-0" />
                        </button>
                      </li>
                    ))}

                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          closeMenu();
                          openTrackOrderDrawer();
                        }}
                        className="w-full py-4 flex items-center justify-between text-left text-[13px] font-semibold uppercase tracking-[0.06em] text-espresso hover:text-teal-brand transition-colors cursor-pointer"
                      >
                        <span>Track Order</span>
                      </button>
                    </li>

                    <li>
                      <button
                        type="button"
                        onClick={() => setSubmenu({ kind: 'care' })}
                        className="w-full py-4 flex items-center justify-between text-left text-[13px] font-semibold uppercase tracking-[0.06em] text-espresso hover:text-teal-brand transition-colors cursor-pointer"
                      >
                        <span>Customer Care</span>
                        <ChevronRight className="w-4 h-4 text-espresso-muted shrink-0" />
                      </button>
                    </li>
                  </ul>

                  {/* Subtle Utility Links */}
                  <div className="pt-5 pb-6 space-y-4">
                    <button
                      type="button"
                      onClick={() => {
                        closeMenu();
                        openWishlistDrawer();
                      }}
                      className="flex items-center justify-between w-full text-xs font-medium text-espresso-muted hover:text-espresso cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Heart className="w-3.5 h-3.5" />
                        Saved Wishlist
                      </span>
                      <span className="tabular-nums">{wishlist.length}</span>
                    </button>

                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-espresso-muted">
                        <Globe className="w-3.5 h-3.5" />
                        Currency
                      </span>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                        aria-label="Select display currency"
                        className="bg-pearl border border-line rounded-md px-2.5 py-1.5 text-xs font-medium text-espresso cursor-pointer"
                      >
                        {CURRENCY_LIST.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </nav>
              )}

              {submenu.kind === 'collection' && (
                <div>
                  <ul className="divide-y divide-line border-b border-line">
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          const target = submenu.collectionName;
                          closeMenu();
                          onNavigateHome(target, 'collection');
                        }}
                        className="w-full py-4 flex items-center justify-between text-left text-[13px] font-semibold uppercase tracking-[0.06em] text-teal-brand hover:text-teal-hover transition-colors cursor-pointer"
                      >
                        <span>View All {submenu.collectionName}</span>
                        <ChevronRight className="w-4 h-4 shrink-0" />
                      </button>
                    </li>

                    {activeCollectionProducts.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            closeMenu();
                            onNavigateProduct(item.slug);
                          }}
                          className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:text-teal-brand transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-espresso truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-espresso-muted tabular-nums mt-0.5">
                              {formatPrice(item.priceUsd)}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-espresso-subtle shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {submenu.kind === 'care' && (
                <ul className="divide-y divide-line border-b border-line">
                  {(
                    [
                      { label: 'Shipping & Duties', key: 'shipping' },
                      { label: 'Returns & Replacements', key: 'returns' },
                      { label: 'FAQ', key: 'faq' },
                      { label: 'Contact Support', key: 'contact' },
                    ] as const
                  ).map((row) => (
                    <li key={row.key}>
                      <button
                        type="button"
                        onClick={() => handleOpenInfo(row.key)}
                        className="w-full py-4 flex items-center justify-between text-left text-[13px] font-semibold uppercase tracking-[0.06em] text-espresso hover:text-teal-brand transition-colors cursor-pointer"
                      >
                        <span>{row.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
