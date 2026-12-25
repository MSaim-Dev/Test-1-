/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ProductCatalog } from './components/ProductCatalog';
import { ProductPage } from './components/ProductPage';
import { TrustAndStory } from './components/TrustAndStory';
import {
  Footer,
  InfoModal,
  OrderConfirmationModal,
  ToastStack,
} from './components/FooterAndModals';
import { CartDrawer } from './components/CartDrawer';
import { WishlistDrawer } from './components/WishlistDrawer';
import { TrackOrderDrawer } from './components/TrackOrderDrawer';
import { AdminApp } from './components/admin/AdminApp';
import { NicheFilter } from './types/store';

type AppRoute =
  | { view: 'admin' }
  | { view: 'product'; slug: string }
  | { view: 'home' };

function parseHashRoute(): AppRoute {
  const raw = window.location.hash;
  const lower = raw.toLowerCase();
  if (lower === '#/admin' || lower.startsWith('#/admin/')) {
    return { view: 'admin' };
  }
  if (lower.startsWith('#/product/')) {
    const slugPart = raw.slice('#/product/'.length).split('?')[0].split('/')[0];
    if (slugPart) {
      try {
        return { view: 'product', slug: decodeURIComponent(slugPart) };
      } catch {
        return { view: 'product', slug: slugPart };
      }
    }
  }
  return { view: 'home' };
}

function StorefrontShell({
  route,
  onNavigateProduct,
  onNavigateHome,
}: {
  route: { view: 'home' } | { view: 'product'; slug: string };
  onNavigateProduct: (slug: string) => void;
  onNavigateHome: () => void;
}) {
  const { setNicheFilter } = useStore();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const navigateHomeWithFilter = useCallback(
    (niche?: NicheFilter, scrollTarget: 'top' | 'collection' = 'collection') => {
      if (niche) {
        setNicheFilter(niche);
      }
      const wasProduct = route.view === 'product';
      if (wasProduct) {
        onNavigateHome();
      }
      if (scrollTarget === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      window.setTimeout(
        () => {
          const el = document.getElementById('collection');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        },
        wasProduct ? 80 : 0
      );
    },
    [onNavigateHome, route.view, setNicheFilter]
  );

  const handleFocusSearch = useCallback(() => {
    const wasProduct = route.view === 'product';
    if (wasProduct) {
      onNavigateHome();
    }
    window.setTimeout(
      () => {
        const el = document.getElementById('collection');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        window.setTimeout(() => {
          searchInputRef.current?.focus();
        }, 300);
      },
      wasProduct ? 90 : 0
    );
  }, [onNavigateHome, route.view]);

  return (
    <div className="min-h-screen flex flex-col bg-pearl text-espresso">
      <Header
        onFocusSearch={handleFocusSearch}
        onNavigateHome={(niche, scrollTarget) => navigateHomeWithFilter(niche, scrollTarget)}
        onNavigateProduct={onNavigateProduct}
      />
      <main className="flex-1">
        {route.view === 'product' ? (
          <ProductPage
            slug={route.slug}
            onNavigateHome={(niche) => navigateHomeWithFilter(niche ?? 'All', 'collection')}
            onNavigateProduct={onNavigateProduct}
          />
        ) : (
          <>
            <Hero />
            <ProductCatalog
              searchInputRef={searchInputRef}
              onSelectProduct={onNavigateProduct}
            />
            <TrustAndStory />
          </>
        )}
      </main>
      <Footer
        onNavigateHome={(niche) => navigateHomeWithFilter(niche, 'collection')}
      />

      {/* Overlays & Interactive Drawers */}
      <CartDrawer />
      <WishlistDrawer onSelectProduct={onNavigateProduct} />
      <TrackOrderDrawer />
      <OrderConfirmationModal />
      <InfoModal />
      <ToastStack />
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateHome = useCallback(() => {
    window.location.hash = '';
    setRoute({ view: 'home' });
  }, []);

  const navigateProduct = useCallback((slug: string) => {
    window.location.hash = `#/product/${encodeURIComponent(slug)}`;
    setRoute({ view: 'product', slug });
  }, []);

  return (
    <ErrorBoundary>
      {route.view === 'admin' ? (
        <AdminApp onOpenStorefront={navigateHome} />
      ) : (
        <StoreProvider>
          <StorefrontShell
            route={route}
            onNavigateProduct={navigateProduct}
            onNavigateHome={navigateHome}
          />
        </StoreProvider>
      )}
    </ErrorBoundary>
  );
}
