import { useState } from 'react';
import { Globe, Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { CURRENCY_LIST, SHIPPING_REGIONS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CurrencyCode, NicheFilter } from '../types/store';

interface HeaderProps {
  onFocusSearch: () => void;
  onNavigateHome: (niche?: NicheFilter, scrollTarget?: 'top' | 'collection') => void;
}

export function Header({ onFocusSearch, onNavigateHome }: HeaderProps) {
  const {
    collections,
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

  const mobileNavItems: Array<{ label: string; niche?: NicheFilter; action?: 'track' }> = [
    { label: 'Shop All', niche: 'All' },
    ...collections.map((c) => ({
      label: c.name,
      niche: c.name,
    })),
    { label: 'Track Order', action: 'track' },
  ];

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const regionCfg = SHIPPING_REGIONS[region];

  const handleNavClick = (item: (typeof navItems)[number]) => {
    setMobileMenuOpen(false);
    if (item.action === 'track') {
      openTrackOrderDrawer();
      return;
    }
    if (item.niche) {
      onNavigateHome(item.niche, 'collection');
    }
  };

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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden -ml-2 p-2 text-espresso hover:text-teal-brand transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigateHome('All', 'top');
              }}
              className="font-display text-xl sm:text-2xl font-medium tracking-tight text-espresso whitespace-nowrap shrink-0 cursor-pointer"
            >
              Alder &amp; Still
            </button>
          </div>

          {/* Zone 2: Single-line Nav Links */}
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
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onFocusSearch}
              aria-label="Search products"
              className="p-2.5 text-espresso-muted hover:text-espresso transition-colors cursor-pointer rounded-md"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={openWishlistDrawer}
              aria-label={`Wishlist (${wishlist.length} saved)`}
              className="relative p-2.5 text-espresso-muted hover:text-espresso transition-colors cursor-pointer rounded-md flex items-center gap-1"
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
              className="ml-1 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>Bag</span>
              <span className="tabular-nums">({cartItemCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-line bg-surface animate-fade-in">
            <div className="px-4 py-4 space-y-1">
              {mobileNavItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className="w-full text-left px-3 py-2.5 rounded-md text-sm font-medium text-espresso hover:bg-pearl transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-3 mt-3 border-t border-line px-3 flex items-center justify-between">
                <span className="text-xs text-espresso-muted">Display currency</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  aria-label="Select display currency"
                  className="bg-pearl border border-line rounded-md px-2.5 py-1.5 text-xs font-medium text-espresso"
                >
                  {CURRENCY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
