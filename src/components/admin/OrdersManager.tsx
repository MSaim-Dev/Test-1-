import React, { useMemo, useState } from 'react';
import { Search, Trash2, X } from 'lucide-react';
import { deleteOrderDoc, updateOrderFulfillment } from '../../lib/firestoreStore';
import { OrderRecord, OrderStage } from '../../types/store';
import { StoreImage } from '../StoreImage';

const STAGE_META: Record<OrderStage, { label: string; colorClass: string }> = {
  0: { label: 'Order Confirmed', colorClass: 'text-espresso-muted' },
  1: { label: 'Quality Check', colorClass: 'text-[#B45309]' },
  2: { label: 'In Transit', colorClass: 'text-[#2563EB]' },
  3: { label: 'Delivered', colorClass: 'text-teal-brand' },
};

interface OrdersManagerProps {
  orders: OrderRecord[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function OrdersManager({
  orders,
  loading,
  onRefresh,
  onToast,
}: OrdersManagerProps) {
  const [stageFilter, setStageFilter] = useState<'all' | OrderStage>('all');
  const [search, setSearch] = useState('');
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [editStage, setEditStage] = useState<OrderStage>(0);
  const [editCarrier, setEditCarrier] = useState('');
  const [editTracking, setEditTracking] = useState('');
  const [editEta, setEditEta] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStage = stageFilter === 'all' || o.stage === stageFilter;
      const matchesQ =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.country.toLowerCase().includes(q);
      return matchesStage && matchesQ;
    });
  }, [orders, stageFilter, search]);

  const openOrder = (ord: OrderRecord) => {
    setActiveOrder(ord);
    setEditStage(ord.stage);
    setEditCarrier(ord.carrierName);
    setEditTracking(ord.trackingNumber);
    setEditEta(ord.estimatedWindow);
    setConfirmDelete(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setSaving(true);
    try {
      await updateOrderFulfillment(activeOrder.id, {
        stage: editStage,
        carrierName: editCarrier || activeOrder.carrierName,
        trackingNumber: editTracking || activeOrder.trackingNumber,
        estimatedWindow: editEta || activeOrder.estimatedWindow,
      });
      await onRefresh();
      onToast(`Updated order ${activeOrder.id} to ${STAGE_META[editStage].label}`);
      setActiveOrder({
        ...activeOrder,
        stage: editStage,
        carrierName: editCarrier,
        trackingNumber: editTracking,
        estimatedWindow: editEta,
      });
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update order.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeOrder) return;
    try {
      await deleteOrderDoc(activeOrder.id);
      await onRefresh();
      onToast(`Deleted order ${activeOrder.id}`);
      setActiveOrder(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete order.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-medium text-espresso">Orders</h2>
        <p className="text-sm text-espresso-muted mt-0.5">
          Inspect guest orders and update fulfillment status synced directly to Track Order lookup.
        </p>
      </div>

      {/* Stage Filter & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          className="flex items-center gap-1 p-1 bg-pearl-deep rounded-md overflow-x-auto"
          role="tablist"
          aria-label="Filter orders by fulfillment stage"
        >
          {(['all', 0, 1, 2, 3] as const).map((st) => {
            const active = stageFilter === st;
            const label = st === 'all' ? 'All Orders' : STAGE_META[st].label;
            return (
              <button
                key={String(st)}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'bg-surface text-espresso shadow-xs' : 'text-espresso-muted hover:text-espresso'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-espresso-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order ID, name, country..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-md text-espresso placeholder:text-espresso-subtle"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 bg-pearl-deep rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <p className="font-display text-lg text-espresso">No orders to display</p>
            <p className="text-sm text-espresso-muted">
              Orders submitted from the storefront checkout appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-line bg-pearl/70 text-xs text-espresso-muted">
                  <th className="py-3 px-4 font-medium">Order ID</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium">Destination</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {filtered.map((ord) => {
                  const meta = STAGE_META[ord.stage] ?? STAGE_META[0];
                  return (
                    <tr
                      key={ord.id}
                      onClick={() => openOrder(ord)}
                      className="hover:bg-pearl/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-medium tabular-nums text-teal-brand">
                        {ord.id}
                      </td>
                      <td className="py-3 px-4 text-xs text-espresso-muted tabular-nums">
                        {ord.createdAt}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-espresso">{ord.customerName}</div>
                        <div className="text-xs text-espresso-subtle">{ord.customerEmail}</div>
                      </td>
                      <td className="py-3 px-4 text-espresso-muted">
                        {ord.city}, {ord.country}
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold ${meta.colorClass}`}>
                        {meta.label}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium text-espresso">
                        {ord.totalFormatted}{' '}
                        <span className="text-[11px] font-normal text-espresso-subtle">
                          {ord.currencyCode}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Slide-over */}
      {activeOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-espresso/40 backdrop-blur-[2px] animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveOrder(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-surface h-full flex flex-col border-l border-line shadow-2xl animate-slide-in-right"
          >
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <div>
                <p className="text-xs text-espresso-muted">{activeOrder.createdAt}</p>
                <h3 className="font-display text-xl font-medium text-espresso tabular-nums">
                  Order {activeOrder.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveOrder(null)}
                aria-label="Close order details"
                className="p-2 text-espresso-muted hover:text-espresso cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Fulfillment Controls */}
              <div className="bg-pearl border border-line rounded-lg p-4 space-y-3.5">
                <h4 className="text-xs font-semibold text-espresso uppercase tracking-wider">
                  Fulfillment &amp; Tracking
                </h4>

                <div>
                  <label className="block text-xs text-espresso-muted mb-1">Order stage</label>
                  <select
                    value={editStage}
                    onChange={(e) => setEditStage(Number(e.target.value) as OrderStage)}
                    className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md text-espresso cursor-pointer"
                  >
                    <option value={0}>0 · Order Confirmed</option>
                    <option value={1}>1 · Quality Check</option>
                    <option value={2}>2 · In Transit</option>
                    <option value={3}>3 · Delivered</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-espresso-muted mb-1">Courier</label>
                    <input
                      type="text"
                      value={editCarrier}
                      onChange={(e) => setEditCarrier(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-surface border border-line rounded-md text-espresso"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-espresso-muted mb-1">Tracking number</label>
                    <input
                      type="text"
                      value={editTracking}
                      onChange={(e) => setEditTracking(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-surface border border-line rounded-md text-espresso tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-espresso-muted mb-1">Estimated arrival</label>
                  <input
                    type="text"
                    value={editEta}
                    onChange={(e) => setEditEta(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surface border border-line rounded-md text-espresso"
                  />
                </div>
              </div>

              {/* Customer & Shipping Info */}
              <div className="space-y-1.5 text-sm">
                <h4 className="text-xs font-semibold text-espresso uppercase tracking-wider mb-2">
                  Shipping Address
                </h4>
                <p className="font-medium text-espresso">{activeOrder.customerName}</p>
                <p className="text-xs text-espresso-muted">{activeOrder.customerEmail}</p>
                <p className="text-xs text-espresso-muted">{activeOrder.address}</p>
                <p className="text-xs text-espresso-muted">
                  {activeOrder.city}, {activeOrder.postalCode}, {activeOrder.country} ({activeOrder.regionLabel})
                </p>
                <p className="text-xs text-espresso-subtle pt-1">
                  Payment: {activeOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card (Simulated)'} ·{' '}
                  {activeOrder.shippingSpeed === 'express' ? 'Express Air' : 'Standard Tracked'}
                </p>
              </div>

              {/* Items Snapshot */}
              <div>
                <h4 className="text-xs font-semibold text-espresso uppercase tracking-wider mb-3">
                  Items ({activeOrder.items.reduce((s, i) => s + i.quantity, 0)})
                </h4>
                <ul className="divide-y divide-line border-t border-b border-line">
                  {activeOrder.items.map((item, idx) => (
                    <li key={`${item.productId}-${idx}`} className="py-3 flex items-center gap-3">
                      <div className="w-12 h-12 rounded overflow-hidden bg-pearl-deep shrink-0">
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
                  <div className="flex justify-between pt-2 border-t border-line text-sm font-semibold text-espresso">
                    <span>Total ({activeOrder.currencyCode})</span>
                    <span className="tabular-nums">{activeOrder.totalFormatted}</span>
                  </div>
                </div>
              </div>

              {/* Delete Order Action */}
              <div className="pt-3 border-t border-line">
                {confirmDelete ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#9B3B2E]">Permanently delete this order?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="px-3 py-1.5 rounded bg-[#9B3B2E] text-white text-xs font-medium cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="text-xs text-espresso-muted cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 text-xs text-espresso-muted hover:text-[#9B3B2E] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete order record
                  </button>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-line bg-pearl/70 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActiveOrder(null)}
                className="px-4 py-2 rounded-md border border-line text-sm text-espresso hover:bg-surface cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Update Order'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
