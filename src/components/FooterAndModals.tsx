import React, { useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { CURRENCY_LIST, FAQ_ITEMS, SHIPPING_REGION_LIST } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CurrencyCode, NicheFilter } from '../types/store';

export function Footer({
  onNavigateHome,
}: {
  onNavigateHome?: (niche: NicheFilter) => void;
} = {}) {
  const {
    collections,
    currency,
    setCurrency,
    setNicheFilter,
    openTrackOrderDrawer,
    openInfoModal,
    newsletterEmail,
    subscribeNewsletter,
  } = useStore();

  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState('');

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError('');
    subscribeNewsletter(trimmed);
    setEmailInput('');
  };

  const jumpToNiche = (niche: NicheFilter) => {
    if (onNavigateHome) {
      onNavigateHome(niche);
      return;
    }
    setNicheFilter(niche);
    const el = document.getElementById('collection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="border-t border-line bg-pearl">
      {/* Newsletter Band */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 border-b border-line">
        <div className="max-w-2xl mx-auto text-center space-y-4">
          <p className="text-xs font-medium text-teal-brand">Quiet Dispatches</p>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-espresso">
            Receive seasonal additions and 10% off your first order.
          </h2>
          <p className="text-sm text-espresso-muted">
            One thoughtful letter a month—no daily sales clutter. Unsubscribe anytime.
          </p>

          {newsletterEmail ? (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-teal-wash border border-teal-line text-sm text-espresso mt-2">
              <Check className="w-4 h-4 text-teal-brand" />
              <span>
                Subscribed as <span className="font-medium">{newsletterEmail}</span> · Use code{' '}
                <span className="font-semibold">WELCOME10</span>
              </span>
            </div>
          ) : (
            <form onSubmit={handleNewsletter} className="max-w-md mx-auto pt-2">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  aria-label="Email address for newsletter"
                  className="flex-1 px-4 py-2.5 text-sm bg-surface border border-line rounded-md text-espresso placeholder:text-espresso-subtle"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Subscribe
                </button>
              </div>
              {emailError && <p className="text-xs text-[#9B3B2E] mt-2">{emailError}</p>}
            </form>
          )}
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-3">
            <p className="font-display text-2xl font-medium text-espresso">Alder &amp; Still</p>
            <p className="text-sm text-espresso-muted leading-relaxed max-w-xs">
              Curated home decor, tactile kitchenware, and minimalist lifestyle objects delivered with care to 45+ countries.
            </p>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-espresso uppercase tracking-wider">Shop</h3>
            <ul className="space-y-2 text-sm text-espresso-muted">
              {['All', ...collections.map((c) => c.name)].map((n) => (
                <li key={n}>
                  <button
                    type="button"
                    onClick={() => jumpToNiche(n)}
                    className="hover:text-espresso transition-colors cursor-pointer"
                  >
                    {n === 'All' ? 'All Goods' : n}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-espresso uppercase tracking-wider">
              Customer Care
            </h3>
            <ul className="space-y-2 text-sm text-espresso-muted">
              <li>
                <button
                  type="button"
                  onClick={() => openTrackOrderDrawer()}
                  className="hover:text-espresso transition-colors cursor-pointer"
                >
                  Track an Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoModal('shipping')}
                  className="hover:text-espresso transition-colors cursor-pointer"
                >
                  Shipping &amp; Duties
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoModal('returns')}
                  className="hover:text-espresso transition-colors cursor-pointer"
                >
                  Returns &amp; Replacements
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoModal('faq')}
                  className="hover:text-espresso transition-colors cursor-pointer"
                >
                  Frequently Asked Questions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInfoModal('contact')}
                  className="hover:text-espresso transition-colors cursor-pointer"
                >
                  Contact Support
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-espresso uppercase tracking-wider">
              Currency &amp; Payments
            </h3>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              aria-label="Footer currency selector"
              className="w-full max-w-[180px] px-3 py-2 bg-surface border border-line rounded-md text-sm text-espresso cursor-pointer"
            >
              {CURRENCY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-espresso-muted pt-1 leading-relaxed">
              Visa · Mastercard · Apple Pay · Cash on Delivery (select regions)
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-espresso-muted">
          <p>© {new Date().getFullYear()} Alder &amp; Still. All rights reserved.</p>
          <p>Sample demo storefront · Orders saved locally in your browser</p>
        </div>
      </div>
    </footer>
  );
}

export function OrderConfirmationModal() {
  const { confirmedOrder, closeConfirmedOrder, openTrackOrderDrawer } = useStore();

  if (!confirmedOrder) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/45 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-confirm-title"
      onClick={closeConfirmedOrder}
    >
      <div
        className="w-full max-w-lg bg-surface border border-line rounded-xl p-6 sm:p-8 shadow-2xl animate-lift-in space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="w-10 h-10 rounded-full bg-teal-wash flex items-center justify-center text-teal-brand">
            <Check className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={closeConfirmedOrder}
            aria-label="Close confirmation"
            className="p-1.5 text-espresso-muted hover:text-espresso cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <p className="text-xs font-medium text-teal-brand">Order {confirmedOrder.id} Confirmed</p>
          <h2 id="order-confirm-title" className="font-display text-2xl sm:text-3xl font-medium text-espresso mt-1">
            Thank you, {confirmedOrder.customerName.split(' ')[0]}.
          </h2>
          <p className="text-sm text-espresso-muted mt-2 leading-relaxed">
            Your receipt is saved in this browser. We&rsquo;re preparing shipment to{' '}
            <span className="text-espresso font-medium">
              {confirmedOrder.city}, {confirmedOrder.country}
            </span>{' '}
            with an estimated window of {confirmedOrder.estimatedWindow}.
          </p>
        </div>

        <div className="bg-pearl border border-line rounded-lg p-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-espresso-muted">Order ID</span>
            <span className="font-semibold tabular-nums text-espresso">{confirmedOrder.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-espresso-muted">Tracking number</span>
            <span className="font-medium tabular-nums text-espresso">{confirmedOrder.trackingNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-espresso-muted">Payment method</span>
            <span className="font-medium text-espresso">
              {confirmedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card (Simulated)'}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-line text-sm font-semibold text-espresso">
            <span>Total ({confirmedOrder.currencyCode})</span>
            <span className="tabular-nums">{confirmedOrder.totalFormatted}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              const id = confirmedOrder.id;
              closeConfirmedOrder();
              openTrackOrderDrawer(id);
            }}
            className="flex-1 py-2.5 px-4 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors cursor-pointer"
          >
            Track This Order
          </button>
          <button
            type="button"
            onClick={closeConfirmedOrder}
            className="flex-1 py-2.5 px-4 rounded-md border border-line text-sm font-medium text-espresso hover:bg-pearl transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}

export function InfoModal() {
  const { infoModal, closeInfoModal, formatPrice, pushToast } = useStore();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState(false);

  if (!infoModal) return null;

  const titles = {
    shipping: 'Shipping & Customs Duties',
    returns: 'Returns & Breakage Protection',
    faq: 'Frequently Asked Questions',
    contact: 'Contact Customer Care',
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMsg.trim()) return;
    setContactSent(true);
    pushToast('Message received by Alder & Still support');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/45 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={titles[infoModal]}
      onClick={() => {
        setContactSent(false);
        closeInfoModal();
      }}
    >
      <div
        className="w-full max-w-xl max-h-[85vh] overflow-y-auto bg-surface border border-line rounded-xl p-6 sm:p-8 shadow-2xl animate-lift-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <h2 className="font-display text-2xl font-medium text-espresso">{titles[infoModal]}</h2>
          <button
            type="button"
            onClick={() => {
              setContactSent(false);
              closeInfoModal();
            }}
            aria-label="Close modal"
            className="p-1.5 text-espresso-muted hover:text-espresso cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {infoModal === 'shipping' && (
          <div className="space-y-4 text-sm text-espresso-muted leading-relaxed">
            <p>
              Orders are inspected and dispatched within 48 hours from the closest partner fulfillment hub. Every parcel ships with an end-to-end tracking number visible in our Track Order drawer.
            </p>
            <div className="divide-y divide-line border-t border-b border-line">
              {SHIPPING_REGION_LIST.map((r) => (
                <div key={r.code} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-medium text-espresso">{r.label}</p>
                    <p className="text-espresso-muted">{r.standardDays} standard · {r.expressDays} express</p>
                  </div>
                  <span className="tabular-nums text-espresso font-medium">
                    Free over {formatPrice(r.freeThresholdUsd)}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs">
              Import taxes and local duties depend on destination thresholds and are typically covered or clarified prior to courier delivery.
            </p>
          </div>
        )}

        {infoModal === 'returns' && (
          <div className="space-y-4 text-sm text-espresso-muted leading-relaxed">
            <p>
              We want every piece to feel right in your home. Unused items in their original packaging can be returned within <span className="font-medium text-espresso">30 days of delivery</span> for a full refund or store exchange.
            </p>
            <p>
              If any ceramic, glass, or wooden object arrives damaged in international transit, share a quick photo within 7 days via our Contact form—we dispatch a free replacement immediately without asking you to ship back broken items.
            </p>
            <p className="text-xs text-espresso-subtle pt-2 border-t border-line">
              Typical refund processing window: 3–5 business days after receipt inspection.
            </p>
          </div>
        )}

        {infoModal === 'faq' && (
          <div className="divide-y divide-line border-t border-b border-line">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left text-sm font-medium text-espresso cursor-pointer"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-espresso-subtle transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-4 text-sm text-espresso-muted leading-relaxed">{item.answer}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {infoModal === 'contact' && (
          contactSent ? (
            <div className="py-6 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-teal-wash text-teal-brand flex items-center justify-center mx-auto">
                <Check className="w-5 h-5" />
              </div>
              <p className="font-medium text-espresso">Thank you for reaching out</p>
              <p className="text-sm text-espresso-muted">
                Our care desk typically replies within one business day across all time zones.
              </p>
              <button
                type="button"
                onClick={() => {
                  setContactSent(false);
                  setContactName('');
                  setContactEmail('');
                  setContactMsg('');
                  closeInfoModal();
                }}
                className="mt-2 px-5 py-2 rounded-md bg-teal-brand text-white text-sm font-medium cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <p className="text-sm text-espresso-muted">
                Questions about plug voltages, bulk gifting, or an international shipment? Send us a note below.
              </p>
              <div>
                <label htmlFor="contact-name" className="block text-xs text-espresso-muted mb-1">
                  Your name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs text-espresso-muted mb-1">
                  Email address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                />
              </div>
              <div>
                <label htmlFor="contact-msg" className="block text-xs text-espresso-muted mb-1">
                  How can we help?
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  required
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                  placeholder="Include your Order ID if asking about an existing parcel."
                  className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso resize-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors cursor-pointer"
              >
                Send Message
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
}

export function ToastStack() {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-xs w-full pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-espresso text-pearl text-xs font-medium shadow-lg animate-lift-in"
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-pearl/70 hover:text-pearl cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
