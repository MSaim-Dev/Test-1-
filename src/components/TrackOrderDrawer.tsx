import React, { useEffect, useState } from 'react';
import { Check, Package, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderRecord } from '../types/store';
import { StoreImage } from './StoreImage';

const STAGES = [
  { label: 'Order Confirmed', note: 'Receipt issued and queued for fulfillment.' },
  { label: 'Quality Check', note: 'Inspected and packed in protective recycled pulp.' },
  { label: 'In Transit', note: 'Departed hub via tracked international courier.' },
  { label: 'Delivered', note: 'Arrived safely at destination address.' },
];

export function TrackOrderDrawer() {
  const {
    trackOrderDrawerOpen,
    trackedOrderPrefill,
    closeTrackOrderDrawer,
    orders,
    findOrder,
    lookupOrderLive,
  } = useStore();

  const [query, setQuery] = useState('');
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);

  useEffect(() => {
    if (!trackOrderDrawerOpen) return;
    const targetId = trackedOrderPrefill || (orders.length > 0 ? orders[0].id : '');
    if (!targetId) return;
    setQuery(targetId);
    const cached = findOrder(targetId);
    if (cached) {
      setActiveOrder(cached);
      setNotFound(false);
    }
    let cancelled = false;
    setLookingUp(true);
    lookupOrderLive(targetId).then((res) => {
      if (cancelled) return;
      setLookingUp(false);
      if (res) {
        setActiveOrder(res);
        setNotFound(false);
      } else if (!cached) {
        setActiveOrder(null);
        setNotFound(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [trackOrderDrawerOpen, trackedOrderPrefill]);

  if (!trackOrderDrawerOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookingUp(true);
    const match = await lookupOrderLive(query);
    setLookingUp(false);
    if (match) {
      setActiveOrder(match);
      setNotFound(false);
    } else {
      setActiveOrder(null);
      setNotFound(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-espresso/40 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Track order"
      onClick={closeTrackOrderDrawer}
    >
      <div
        className="w-full max-w-md bg-surface h-full flex flex-col border-l border-line shadow-2xl animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <h2 className="font-display text-xl font-medium text-espresso">Track Order</h2>
          <button
            type="button"
            onClick={closeTrackOrderDrawer}
            aria-label="Close order tracking"
            className="p-2 text-espresso-muted hover:text-espresso cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <form onSubmit={handleSearch} className="space-y-2">
            <label htmlFor="track-order-input" className="block text-xs text-espresso-muted">
              Enter your Order ID (try sample <span className="font-medium text-espresso">AS-1042</span>)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-espresso-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="track-order-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="AS-1042"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={lookingUp}
                className="px-4 py-2 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                {lookingUp ? 'Checking...' : 'Look up'}
              </button>
            </div>
          </form>

          {/* Recent Browser Orders Selector */}
          {orders.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-espresso-muted">Recent orders saved in this browser</p>
              <div className="flex flex-wrap gap-2">
                {orders.map((ord) => {
                  const selected = activeOrder?.id === ord.id;
                  return (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => {
                        setQuery(ord.id);
                        setActiveOrder(ord);
                        setNotFound(false);
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium border tabular-nums transition-colors cursor-pointer ${
                        selected
                          ? 'border-teal-brand bg-teal-wash/60 text-teal-brand'
                          : 'border-line bg-pearl text-espresso-muted hover:text-espresso'
                      }`}
                    >
                      {ord.id}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {notFound && (
            <div className="bg-pearl border border-line rounded-lg p-5 text-center">
              <Package className="w-7 h-7 text-espresso-subtle/60 mx-auto mb-2" strokeWidth={1.25} />
              <p className="text-sm font-medium text-espresso">Order not found</p>
              <p className="text-xs text-espresso-muted mt-1">
                Check your Order ID or select one of the recent orders above.
              </p>
            </div>
          )}

          {activeOrder && (
            <div className="space-y-6 border-t border-line pt-5">
              {/* Order Summary Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-espresso-muted">Order {activeOrder.id}</p>
                  <h3 className="font-display text-lg font-medium text-espresso mt-0.5">
                    {STAGES[activeOrder.stage].label}
                  </h3>
                  <p className="text-xs text-espresso-muted mt-1">
                    Est. arrival: <span className="text-espresso font-medium">{activeOrder.estimatedWindow}</span>
                  </p>
                </div>
                <span className="text-xs text-espresso-subtle tabular-nums">
                  {activeOrder.createdAt}
                </span>
              </div>

              {/* 4-Stage Fulfillment Timeline */}
              <ol className="space-y-4">
                {STAGES.map((st, idx) => {
                  const done = idx <= activeOrder.stage;
                  const current = idx === activeOrder.stage;
                  return (
                    <li key={st.label} className="flex items-start gap-3.5">
                      <div className="flex flex-col items-center">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs border ${
                            done
                              ? 'bg-teal-brand border-teal-brand text-white'
                              : 'bg-surface border-line text-espresso-subtle'
                          }`}
                        >
                          {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </span>
                        {idx < STAGES.length - 1 && (
                          <span
                            className={`w-px h-7 mt-1 ${
                              idx < activeOrder.stage ? 'bg-teal-brand' : 'bg-line'
                            }`}
                          />
                        )}
                      </div>
                      <div className="pt-0.5">
                        <p className={`text-sm font-medium ${current ? 'text-teal-brand' : done ? 'text-espresso' : 'text-espresso-subtle'}`}>
                          {st.label}
                        </p>
                        <p className="text-xs text-espresso-muted mt-0.5">{st.note}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Shipping Meta */}
              <div className="bg-pearl border border-line rounded-lg p-4 space-y-1.5 text-xs">
                <div className="flex justify-between gap-3">
                  <span className="text-espresso-muted">Courier</span>
                  <span className="text-espresso font-medium">{activeOrder.carrierName}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-espresso-muted">Tracking #</span>
                  <span className="text-espresso font-medium tabular-nums">{activeOrder.trackingNumber}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-espresso-muted">Destination</span>
                  <span className="text-espresso font-medium text-right">
                    {activeOrder.city}, {activeOrder.country}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-espresso-muted">Payment</span>
                  <span className="text-espresso font-medium">
                    {activeOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card (Simulated)'}
                  </span>
                </div>
              </div>

              {/* Itemized Receipt Snapshot */}
              <div>
                <h4 className="text-xs font-semibold text-espresso uppercase tracking-wider mb-3">
                  Items ({activeOrder.items.reduce((s, i) => s + i.quantity, 0)})
                </h4>
                <ul className="divide-y divide-line border-t border-b border-line">
                  {activeOrder.items.map((item, i) => (
                    <li key={`${item.productId}-${i}`} className="py-3 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-md overflow-hidden bg-pearl-deep shrink-0">
                        <StoreImage
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-espresso truncate">{item.title}</p>
                        <p className="text-[11px] text-espresso-muted">
                          {item.variantName} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-espresso">
                        {item.lineTotalFormatted}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 space-y-1 text-xs">
                  <div className="flex justify-between text-espresso-muted">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-espresso">{activeOrder.subtotalFormatted}</span>
                  </div>
                  {activeOrder.discountFormatted && (
                    <div className="flex justify-between text-teal-brand">
                      <span>Discount ({activeOrder.promoCode})</span>
                      <span className="tabular-nums">{activeOrder.discountFormatted}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-espresso-muted">
                    <span>Shipping</span>
                    <span className="tabular-nums text-espresso">{activeOrder.shippingFormatted}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-espresso pt-1.5 border-t border-line">
                    <span>Total ({activeOrder.currencyCode})</span>
                    <span className="tabular-nums">{activeOrder.totalFormatted}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
