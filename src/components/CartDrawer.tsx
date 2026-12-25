import React, { useState } from 'react';
import { ArrowLeft, Check, Globe, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { SHIPPING_REGION_LIST, SHIPPING_REGIONS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { PaymentMethod, ShippingRegionCode } from '../types/store';
import { StoreImage } from './StoreImage';

export function CartDrawer() {
  const {
    products,
    cartDrawerOpen,
    cartDrawerStep,
    setCartDrawerStep,
    closeCartDrawer,
    cart,
    cartItemCount,
    subtotalUsd,
    discountUsd,
    shippingUsd,
    totalUsd,
    freeShippingRemainingUsd,
    freeShippingProgress,
    region,
    setRegion,
    shippingSpeed,
    setShippingSpeed,
    promoCode,
    promoLabel,
    applyPromoCode,
    clearPromoCode,
    formatPrice,
    updateCartQuantity,
    removeFromCart,
    placeOrder,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Guest checkout form state
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!cartDrawerOpen) return null;

  const regionCfg = SHIPPING_REGIONS[region];

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoFeedback(res);
    if (res.ok) setPromoInput('');
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!customerName.trim() || !customerEmail.trim() || !address.trim() || !city.trim() || !postalCode.trim() || !country.trim()) {
      setFormError('Please complete all required shipping fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setFormError('Please enter a valid email address for your receipt.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await placeOrder({
        customerName,
        customerEmail,
        address,
        city,
        postalCode,
        country,
        paymentMethod,
      });
      setCustomerName('');
      setCustomerEmail('');
      setAddress('');
      setCity('');
      setPostalCode('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-espresso/40 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={cartDrawerStep === 'bag' ? 'Shopping bag' : 'Guest checkout'}
      onClick={closeCartDrawer}
    >
      <div
        className="w-full max-w-md bg-surface h-full flex flex-col border-l border-line shadow-2xl animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {cartDrawerStep === 'checkout' && (
              <button
                type="button"
                onClick={() => setCartDrawerStep('bag')}
                aria-label="Back to shopping bag"
                className="-ml-1 p-1.5 text-espresso-muted hover:text-espresso cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-xl font-medium text-espresso">
              {cartDrawerStep === 'bag' ? `Your Bag (${cartItemCount})` : 'Guest Checkout'}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeCartDrawer}
            aria-label="Close drawer"
            className="p-2 text-espresso-muted hover:text-espresso cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Empty State */}
        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
            <ShoppingBag className="w-10 h-10 text-espresso-subtle/50 mb-4" strokeWidth={1.25} />
            <h3 className="font-display text-xl font-medium text-espresso mb-2">
              Your bag is empty
            </h3>
            <p className="text-sm text-espresso-muted mb-6 max-w-xs">
              Explore calm home decor, kitchenware, and daily workspace essentials with worldwide tracked delivery.
            </p>
            <button
              type="button"
              onClick={closeCartDrawer}
              className="px-6 py-2.5 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : cartDrawerStep === 'bag' ? (
          <>
            {/* Scrollable Bag Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Free Shipping Progress */}
              <div className="bg-pearl rounded-lg p-4 border border-line">
                <p className="text-xs text-espresso mb-2 tabular-nums">
                  {freeShippingRemainingUsd <= 0 ? (
                    <span className="font-medium text-teal-brand">
                      You unlocked free standard shipping to {regionCfg.label}.
                    </span>
                  ) : (
                    <>
                      Add <span className="font-semibold">{formatPrice(freeShippingRemainingUsd)}</span> more for free standard shipping to {regionCfg.label}.
                    </>
                  )}
                </p>
                <div className="h-1.5 w-full bg-line rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-brand transition-all duration-300"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>

              {/* Cart Items */}
              <ul className="divide-y divide-line">
                {cart.map((item) => {
                  const product = products.find((p) => p.id === item.productId);
                  if (!product) return null;
                  const variant =
                    product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];

                  return (
                    <li key={`${item.productId}-${item.variantId}`} className="py-4 flex gap-4">
                      <div className="w-20 h-20 rounded-md overflow-hidden bg-pearl-deep shrink-0">
                        <StoreImage
                          src={product.image}
                          alt={product.imageAlt}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-medium text-espresso truncate">
                            {product.title}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.productId, item.variantId)}
                            aria-label={`Remove ${product.title}`}
                            className="text-espresso-subtle hover:text-[#9B3B2E] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-espresso-muted mt-0.5">{variant.name}</p>

                        <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                          <div className="inline-flex items-center border border-line rounded-md bg-pearl">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="p-1.5 text-espresso-muted hover:text-espresso cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center text-xs font-medium tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="p-1.5 text-espresso-muted hover:text-espresso cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-sm font-semibold tabular-nums text-espresso">
                            {formatPrice(product.priceUsd * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Regional Shipping Estimator */}
              <div className="border-t border-line pt-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-espresso">
                  <Globe className="w-3.5 h-3.5 text-teal-brand" aria-hidden="true" />
                  <span>Regional Shipping Estimator</span>
                </div>

                <div>
                  <label htmlFor="estimator-region" className="sr-only">
                    Destination region
                  </label>
                  <select
                    id="estimator-region"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as ShippingRegionCode)}
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso cursor-pointer"
                  >
                    {SHIPPING_REGION_LIST.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.label} — {r.countriesHint}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShippingSpeed('standard')}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      shippingSpeed === 'standard'
                        ? 'border-teal-brand bg-teal-wash/50'
                        : 'border-line bg-surface hover:border-espresso/30'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-espresso">
                      <span>Standard</span>
                      <span className="tabular-nums">
                        {freeShippingRemainingUsd <= 0
                          ? 'Free'
                          : formatPrice(regionCfg.standardUsd)}
                      </span>
                    </div>
                    <p className="text-[11px] text-espresso-muted mt-1">{regionCfg.standardDays}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingSpeed('express')}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      shippingSpeed === 'express'
                        ? 'border-teal-brand bg-teal-wash/50'
                        : 'border-line bg-surface hover:border-espresso/30'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-espresso">
                      <span>Express Air</span>
                      <span className="tabular-nums">{formatPrice(regionCfg.expressUsd)}</span>
                    </div>
                    <p className="text-[11px] text-espresso-muted mt-1">{regionCfg.expressDays}</p>
                  </button>
                </div>
              </div>

              {/* Promo Code */}
              <div className="border-t border-line pt-5">
                {promoCode ? (
                  <div className="flex items-center justify-between bg-teal-wash/60 border border-teal-line rounded-md px-3.5 py-2.5">
                    <div className="flex items-center gap-2 text-xs text-espresso">
                      <Check className="w-3.5 h-3.5 text-teal-brand" />
                      <span className="font-medium">{promoCode}</span>
                      <span className="text-espresso-muted">· {promoLabel}</span>
                    </div>
                    <button
                      type="button"
                      onClick={clearPromoCode}
                      className="text-xs text-espresso-muted hover:text-espresso underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyPromo} className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Promo code (e.g. WELCOME10)"
                        aria-label="Promo code"
                        className="flex-1 px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso placeholder:text-espresso-subtle"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-md border border-line text-xs font-medium text-espresso hover:bg-pearl transition-colors cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {promoFeedback && (
                      <p className={`text-xs ${promoFeedback.ok ? 'text-teal-brand' : 'text-[#9B3B2E]'}`}>
                        {promoFeedback.message}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>

            {/* Sticky Bag Footer Summary */}
            <div className="px-6 py-5 border-t border-line bg-pearl/70 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-espresso-muted">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-espresso">{formatPrice(subtotalUsd)}</span>
                </div>
                {discountUsd > 0 && (
                  <div className="flex justify-between text-teal-brand">
                    <span>Discount ({promoCode})</span>
                    <span className="tabular-nums">-{formatPrice(discountUsd)}</span>
                  </div>
                )}
                <div className="flex justify-between text-espresso-muted">
                  <span>Estimated shipping ({regionCfg.label})</span>
                  <span className="tabular-nums text-espresso">
                    {shippingUsd === 0 ? 'Free' : formatPrice(shippingUsd)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-base text-espresso pt-2 border-t border-line">
                  <span>Estimated total</span>
                  <span className="tabular-nums">{formatPrice(totalUsd)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCartDrawerStep('checkout')}
                className="w-full py-3 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        ) : (
          /* Guest Checkout Form */
          <form onSubmit={handleCheckoutSubmit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <p className="text-xs text-espresso-muted leading-relaxed">
                No account needed. Your order receipt and live tracking code will be saved directly in this browser.
              </p>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-espresso uppercase tracking-wider">
                  Contact &amp; Delivery
                </h3>

                <div>
                  <label htmlFor="co-name" className="block text-xs text-espresso-muted mb-1">
                    Full name *
                  </label>
                  <input
                    id="co-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Claire Bennett"
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                  />
                </div>

                <div>
                  <label htmlFor="co-email" className="block text-xs text-espresso-muted mb-1">
                    Email address *
                  </label>
                  <input
                    id="co-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="claire@example.com"
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                  />
                </div>

                <div>
                  <label htmlFor="co-address" className="block text-xs text-espresso-muted mb-1">
                    Street address *
                  </label>
                  <input
                    id="co-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="18 Meadow Lane, Apt 4B"
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="co-city" className="block text-xs text-espresso-muted mb-1">
                      City *
                    </label>
                    <input
                      id="co-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Toronto"
                      className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                    />
                  </div>
                  <div>
                    <label htmlFor="co-postal" className="block text-xs text-espresso-muted mb-1">
                      Postal code *
                    </label>
                    <input
                      id="co-postal"
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="M5V 2T6"
                      className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="co-country" className="block text-xs text-espresso-muted mb-1">
                    Country *
                  </label>
                  <input
                    id="co-country"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-line space-y-2.5">
                <h3 className="text-xs font-semibold text-espresso uppercase tracking-wider">
                  Payment Method
                </h3>
                <label className="flex items-start gap-3 p-3 rounded-md border border-line cursor-pointer has-[:checked]:border-teal-brand has-[:checked]:bg-teal-wash/40">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="card"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    className="mt-0.5 accent-teal-brand"
                  />
                  <div>
                    <div className="text-sm font-medium text-espresso">Credit / Debit Card</div>
                    <p className="text-xs text-espresso-muted">
                      Simulated instant authorization (no card charged).
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-md border border-line cursor-pointer has-[:checked]:border-teal-brand has-[:checked]:bg-teal-wash/40">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-0.5 accent-teal-brand"
                  />
                  <div>
                    <div className="text-sm font-medium text-espresso">Cash on Delivery</div>
                    <p className="text-xs text-espresso-muted">
                      Pay <span className="tabular-nums font-medium">{formatPrice(totalUsd)}</span> upon courier arrival in eligible regions.
                    </p>
                  </div>
                </label>
              </div>

              {formError && (
                <p className="text-xs text-[#9B3B2E] bg-[#FDF2F0] border border-[#F2CFC9] rounded-md px-3 py-2">
                  {formError}
                </p>
              )}
            </div>

            <div className="px-6 py-5 border-t border-line bg-pearl/70 space-y-3">
              <div className="flex justify-between text-xs text-espresso-muted">
                <span>
                  {regionCfg.label} · {shippingSpeed === 'express' ? regionCfg.expressDays : regionCfg.standardDays}
                </span>
                <span className="font-semibold text-sm text-espresso tabular-nums">
                  {formatPrice(totalUsd)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover disabled:opacity-60 transition-colors cursor-pointer tabular-nums"
              >
                {submitting ? 'Placing Order...' : `Place Order · ${formatPrice(totalUsd)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
