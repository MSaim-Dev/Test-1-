import React, { useEffect, useState } from 'react';
import { ChevronDown, Heart, Minus, Plus, Star, X } from 'lucide-react';
import { SHIPPING_REGIONS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { StoreImage } from './StoreImage';

export function ProductDetailModal() {
  const {
    products,
    selectedProductId,
    closeProductModal,
    formatPrice,
    region,
    addToCart,
    toggleWishlist,
    isWishlisted,
    getReviewsForProduct,
    addReview,
    openCartDrawer,
  } = useStore();

  const product = products.find((p) => p.id === selectedProductId) ?? null;

  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<'specs' | 'care' | 'shipping' | null>('specs');

  // Review form state
  const [author, setAuthor] = useState('');
  const [location, setLocation] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    if (product) {
      setVariantId(product.variants[0].id);
      setQuantity(1);
      setOpenAccordion('specs');
      setReviewError('');
    }
  }, [product]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const saved = isWishlisted(product.id);
  const reviews = getReviewsForProduct(product.id);
  const regionCfg = SHIPPING_REGIONS[region];

  const handleAddAndOpen = () => {
    addToCart(product.id, activeVariant.id, quantity, true);
    closeProductModal();
    openCartDrawer('bag');
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !comment.trim()) {
      setReviewError('Please add your name and a brief review.');
      return;
    }
    setReviewError('');
    addReview(product.id, {
      author: author.trim(),
      location: location.trim() || 'International Buyer',
      rating,
      comment: comment.trim(),
    });
    setAuthor('');
    setLocation('');
    setRating(5);
    setComment('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-espresso/45 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={closeProductModal}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] bg-surface rounded-xl border border-line overflow-y-auto shadow-2xl animate-lift-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeProductModal}
          aria-label="Close product details"
          className="sticky top-4 float-right mr-4 z-10 w-9 h-9 rounded-full bg-surface/95 border border-line flex items-center justify-center text-espresso-muted hover:text-espresso transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="clear-none grid grid-cols-1 md:grid-cols-2">
          {/* Media Column */}
          <div className="bg-pearl-deep md:sticky md:top-0 self-start">
            <div className="aspect-[4/3] md:aspect-auto md:h-[460px] w-full overflow-hidden">
              <StoreImage
                src={product.image}
                alt={product.imageAlt}
                label={product.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="p-6 sm:p-8 flex flex-col">
            <div className="flex items-center gap-2 text-xs text-espresso-muted mb-2 pr-8">
              <span>{product.niche}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-teal-brand text-teal-brand" aria-hidden="true" />
                {product.rating.toFixed(1)} ({product.reviewCount + Math.max(0, reviews.length - 2)} reviews)
              </span>
            </div>

            <h2 id="pdp-title" className="font-display text-2xl sm:text-3xl font-medium text-espresso leading-tight">
              {product.title}
            </h2>

            <div className="flex items-baseline gap-2.5 mt-3 tabular-nums">
              <span className="text-xl font-semibold text-espresso">
                {formatPrice(product.priceUsd)}
              </span>
              {product.compareAtUsd && (
                <span className="text-sm text-espresso-subtle line-through">
                  {formatPrice(product.compareAtUsd)}
                </span>
              )}
              <span className="text-xs text-teal-brand font-medium ml-auto">
                In stock · {activeVariant.stock} ready
              </span>
            </div>

            <p className="text-sm text-espresso-muted leading-relaxed mt-4">
              {product.description}
            </p>

            {/* Finish Selector */}
            <div className="mt-6">
              <div className="text-xs text-espresso-muted mb-2.5">
                Finish: <span className="text-espresso font-medium">{activeVariant.name}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setVariantId(variant.id);
                        setQuantity(1);
                      }}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-teal-brand bg-teal-wash/60 text-espresso'
                          : 'border-line bg-surface text-espresso-muted hover:border-espresso/40'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-espresso/15"
                        style={{ backgroundColor: variant.hex }}
                      />
                      <span>{variant.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Primary Purchase Controls */}
            <div className="mt-6 flex items-center gap-3">
              <div className="inline-flex items-center border border-line rounded-md bg-pearl">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2.5 text-espresso-muted hover:text-espresso cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-medium tabular-nums text-espresso">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(activeVariant.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="p-2.5 text-espresso-muted hover:text-espresso cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddAndOpen}
                className="flex-1 px-5 py-2.5 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors whitespace-nowrap cursor-pointer tabular-nums"
              >
                Add to Bag · {formatPrice(product.priceUsd * quantity)}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`p-2.5 rounded-md border transition-colors cursor-pointer ${
                  saved
                    ? 'border-teal-brand bg-teal-wash/60 text-teal-brand'
                    : 'border-line text-espresso-muted hover:text-espresso'
                }`}
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-teal-brand' : ''}`} />
              </button>
            </div>

            {/* Expandable Details Accordions */}
            <div className="mt-7 border-t border-line divide-y divide-line">
              {[
                {
                  id: 'specs' as const,
                  title: 'Dimensions & Materials',
                  body: `${product.dimensions}. ${product.materials}.`,
                },
                {
                  id: 'care' as const,
                  title: 'Care Instructions',
                  body: product.care,
                },
                {
                  id: 'shipping' as const,
                  title: `Shipping to ${regionCfg.label}`,
                  body: `${product.dispatchNote} Standard tracked delivery takes ${regionCfg.standardDays} (free over ${formatPrice(regionCfg.freeThresholdUsd)}); Express arrives in ${regionCfg.expressDays}.`,
                },
              ].map((acc) => {
                const isOpen = openAccordion === acc.id;
                return (
                  <div key={acc.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? null : acc.id)}
                      aria-expanded={isOpen}
                      className="w-full py-3.5 flex items-center justify-between text-left text-sm font-medium text-espresso cursor-pointer"
                    >
                      <span>{acc.title}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-espresso-subtle transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-sm text-espresso-muted leading-relaxed">
                        {acc.body}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <div className="border-t border-line bg-pearl/60 p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-7 space-y-5">
              <div>
                <h3 className="font-display text-xl font-medium text-espresso">
                  Customer Reviews
                </h3>
                <p className="text-xs text-espresso-muted mt-0.5 tabular-nums">
                  {reviews.length} shown · Average {product.rating.toFixed(1)} out of 5
                </p>
              </div>

              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="pb-4 border-b border-line last:border-b-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1" aria-label={`${rev.rating} out of 5 stars`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating ? 'fill-teal-brand text-teal-brand' : 'text-line'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-espresso-subtle">{rev.date}</span>
                    </div>
                    <p className="text-sm text-espresso mt-2 leading-relaxed">{rev.comment}</p>
                    <p className="text-xs text-espresso-muted mt-1.5">
                      {rev.author} · {rev.location}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Write a Review Form */}
            <form onSubmit={handleReviewSubmit} className="md:col-span-5 bg-surface border border-line rounded-lg p-5 space-y-3.5 self-start">
              <h4 className="font-medium text-sm text-espresso">Write a review</h4>

              <div>
                <label className="block text-xs text-espresso-muted mb-1">Rating</label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setRating(num)}
                      aria-label={`Rate ${num} stars`}
                      className="p-0.5 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          num <= rating ? 'fill-teal-brand text-teal-brand' : 'text-line'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="review-author" className="block text-xs text-espresso-muted mb-1">
                  Your name
                </label>
                <input
                  id="review-author"
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Clara M."
                  className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                />
              </div>

              <div>
                <label htmlFor="review-location" className="block text-xs text-espresso-muted mb-1">
                  City / Country (optional)
                </label>
                <input
                  id="review-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Amsterdam, Netherlands"
                  className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso"
                />
              </div>

              <div>
                <label htmlFor="review-comment" className="block text-xs text-espresso-muted mb-1">
                  Experience
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How does it feel in your space?"
                  className="w-full px-3 py-2 text-sm bg-pearl border border-line rounded-md text-espresso resize-none"
                />
              </div>

              {reviewError && <p className="text-xs text-[#9B3B2E]">{reviewError}</p>}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-md bg-espresso text-pearl text-xs font-medium hover:bg-espresso/90 transition-colors cursor-pointer"
              >
                Post Review
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
