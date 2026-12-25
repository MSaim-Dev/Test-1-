import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  ArrowUpRight,
  Database,
  FolderKanban,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  X,
} from 'lucide-react';
import { auth, BOOTSTRAP_ADMIN_EMAIL } from '../../lib/firebase';
import {
  checkAdminMembership,
  fetchAllOrders,
  fetchCollections,
  fetchProducts,
  registerBootstrapAdmin,
  replaceCatalogWith20Products,
} from '../../lib/firestoreStore';
import { OrderRecord, Product, StoreCollection } from '../../types/store';
import { AdminAuthGate } from './AdminAuthGate';
import { CollectionsManager } from './CollectionsManager';
import { OrdersManager } from './OrdersManager';
import { ProductsManager } from './ProductsManager';

type AdminTab = 'orders' | 'products' | 'collections';

interface AdminAppProps {
  onOpenStorefront: () => void;
}

export function AdminApp({ onOpenStorefront }: AdminAppProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);

  const [tab, setTab] = useState<AdminTab>('orders');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [collections, setCollections] = useState<StoreCollection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  const verifyAdminRole = useCallback(async (u: User | null) => {
    if (!u) {
      setIsAuthorizedAdmin(false);
      return;
    }
    setCheckingRole(true);
    try {
      const isBootstrapVerified =
        u.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && u.emailVerified;
      if (isBootstrapVerified) {
        const alreadySaved = await checkAdminMembership(u.uid);
        if (!alreadySaved && u.email) {
          await registerBootstrapAdmin(u.uid, u.email).catch(() => undefined);
        }
        setIsAuthorizedAdmin(true);
        return;
      }
      const allowed = await checkAdminMembership(u.uid);
      setIsAuthorizedAdmin(allowed);
    } finally {
      setCheckingRole(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      verifyAdminRole(currentUser);
    });
    return unsub;
  }, [verifyAdminRole]);

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [cols, prods, ords] = await Promise.all([
        fetchCollections(),
        fetchProducts(),
        fetchAllOrders(),
      ]);
      setCollections(cols);
      setProducts(prods);
      setOrders(ords);
    } catch (err) {
      console.error('Admin load error:', err);
      showToast('Could not load Firestore data. Check rules or connection.');
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (isAuthorizedAdmin) {
      loadAll();
    }
  }, [isAuthorizedAdmin, loadAll]);

  const handleReplaceCatalog = async () => {
    setSeeding(true);
    try {
      await replaceCatalogWith20Products();
      await loadAll();
      setConfirmReplace(false);
      showToast('Synced 5 collections & 20 products (orders preserved)');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Catalog replacement failed.');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady || checkingRole || !user || !isAuthorizedAdmin) {
    return (
      <AdminAuthGate
        user={user}
        authReady={authReady}
        isAuthorizedAdmin={isAuthorizedAdmin}
        checkingRole={checkingRole}
        onRecheckAdmin={() => verifyAdminRole(auth.currentUser)}
        onOpenStorefront={onOpenStorefront}
      />
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof Package; count: number }> = [
    { id: 'orders', label: 'Orders', icon: ShoppingBag, count: orders.length },
    { id: 'products', label: 'Products', icon: Package, count: products.length },
    { id: 'collections', label: 'Collections', icon: FolderKanban, count: collections.length },
  ];

  const isEmptyDb = !loadingData && collections.length === 0 && products.length === 0;

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-line flex items-center justify-between">
        <span className="font-display text-xl font-medium text-espresso whitespace-nowrap">
          Alder &amp; Still
        </span>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-espresso-muted hover:text-espresso cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1" aria-label="Admin sections">
        {navItems.map(({ id, label, icon: Icon, count }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-teal-wash text-teal-brand'
                  : 'text-espresso-muted hover:bg-pearl hover:text-espresso'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="w-4 h-4" strokeWidth={1.75} />
                {label}
              </span>
              <span className="text-xs tabular-nums opacity-80">{count}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-line space-y-3">
        <div className="px-1">
          <p className="text-[11px] text-espresso-subtle">Signed in as</p>
          <p className="text-xs font-medium text-espresso truncate">{user.email}</p>
        </div>

        <button
          type="button"
          onClick={onOpenStorefront}
          className="w-full flex items-center justify-between px-3 py-2 rounded-md border border-line text-xs font-medium text-espresso hover:bg-pearl transition-colors cursor-pointer"
        >
          <span>Open Storefront</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => signOut(auth)}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-espresso-muted hover:text-[#9B3B2E] hover:bg-pearl transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-pearl flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-surface border-r border-line sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-espresso/40 backdrop-blur-[2px]"
          onClick={() => setMobileSidebarOpen(false)}
        >
          <aside
            className="w-64 bg-surface h-full border-r border-line shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar with Breadcrumbs */}
        <header className="h-16 bg-surface border-b border-line px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-espresso-muted hover:text-espresso cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm text-espresso-muted truncate">
              Admin <span aria-hidden="true">/</span>{' '}
              <span className="text-espresso font-medium capitalize">{tab}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {confirmReplace ? (
              <div className="flex items-center gap-2 bg-teal-wash border border-teal-line rounded-md px-2.5 py-1">
                <span className="text-[11px] font-medium text-espresso hidden sm:inline">
                  Replace products with 20-item catalog?
                </span>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleReplaceCatalog}
                  className="px-2.5 py-1 rounded bg-teal-brand text-white text-[11px] font-medium hover:bg-teal-hover disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {seeding ? 'Syncing...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => setConfirmReplace(false)}
                  className="text-[11px] text-espresso-muted hover:text-espresso cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReplace(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-teal-line bg-teal-wash/50 text-xs font-medium text-teal-brand hover:bg-teal-wash transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Replace with 20 Products</span>
                <span className="sm:hidden">Sync 20</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenStorefront}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md border border-line text-xs font-medium text-espresso hover:bg-pearl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View Store</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* One-Time Starter Import Banner (shown only on empty DB) */}
          {isEmptyDb && (
            <div className="bg-teal-wash/60 border border-teal-line rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Database className="w-5 h-5 text-teal-brand shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-espresso">
                    Your Firestore catalog is empty
                  </h3>
                  <p className="text-xs text-espresso-muted mt-0.5 leading-relaxed">
                    Import all 5 collections (Home Decor, Kitchen, Lighting, Bath &amp; Linen, Workspace), 20 studio products, and sample order AS-1042 in one click.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleReplaceCatalog}
                className="px-4 py-2 rounded-md bg-teal-brand text-white text-xs font-medium hover:bg-teal-hover disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {seeding ? 'Importing...' : 'Import 5 Collections & 20 Products'}
              </button>
            </div>
          )}

          {tab === 'orders' && (
            <OrdersManager
              orders={orders}
              loading={loadingData}
              onRefresh={loadAll}
              onToast={showToast}
            />
          )}
          {tab === 'products' && (
            <ProductsManager
              products={products}
              collections={collections}
              loading={loadingData}
              onRefresh={loadAll}
              onToast={showToast}
            />
          )}
          {tab === 'collections' && (
            <CollectionsManager
              collections={collections}
              products={products}
              loading={loadingData}
              onRefresh={loadAll}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Admin Toast */}
      {toast && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[60] px-4 py-3 rounded-lg bg-espresso text-pearl text-xs font-medium shadow-lg animate-lift-in max-w-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
