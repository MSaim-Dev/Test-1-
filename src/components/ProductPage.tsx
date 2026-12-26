import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Globe,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { getGalleryForProduct, SHIPPING_REGIONS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/store';
import { StoreImage } from './StoreImage';

interface ProductPageProps {
  slug: string;
  onNavigateHome: (nicheFilter?: string) => void;
  onNavigateProduct: (slug: string) => void;
}

export function ProductPage({
  slug,
  onNavigateHome,
  onNavigateProduct,
}: ProductPageProps) {
  const {
    products,
    catalogLoading,
    formatPrice,
    region,
    addToCart,
    toggleWishlist,
    isWishlisted,
    getReviewsForProduct,
    addReview,
    openCartDrawer,
    openInfoModal,
  } = useStore();

  const product: Product | null = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug) ?? null,
    [products, slug]
  );

  const gallery = useMemo(
    () => (product ? getGalleryForProduct(product, products) : []),
    [product, products]
  );

  const [activeImage, setActiveImage] = useState('');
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
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [slug]);

  useEffect(() => {
    if (product) {
      setActiveImage(product.image);
      setVariantId(product.variants[0]?.id ?? '');
      setQuantity(1);
      setOpenAccordion('specs');
      setReviewError('');
    }
  }, [product]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const same = products.filter(
      (p) => p.id !== product.id && p.collectionId === product.collectionId
    );
    const others = products.filter(
      (p) => p.id !== product.id && p.collectionId !== product.collectionId
    );
    return [...same, ...others].slice(0, 4);
  }, [product, products]);

  if (!product) {
    if (catalogLoading) {
      return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 aspect-[4/3] bg-pearl-deep rounded-lg animate-pulse" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-4 w-24 bg-pearl-deep rounded animate-pulse" />
              <div className="h-10 w-3/4 bg-pearl-deep rounded animate-pulse" />
              <div className="h-6 w-32 bg-pearl-deep rounded animate-pulse" />
              <div className="h-24 w-full bg-pearl-deep rounded animate-pulse" />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-medium text-espresso">Product not found</h1>
        <p className="text-sm text-espresso-muted">
          This item may have been removed or renamed. Explore our full collection below.
        </p>
        <button
          type="button"
          onClick={() => onNavigateHome('All')}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Storefront
        </button>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const saved = isWishlisted(product.id);
  const reviews = getReviewsForProduct(product.id);
  const regionCfg = SHIPPING_REGIONS[region];
  const savingsPercent =
    product.compareAtUsd && product.compareAtUsd > product.priceUsd
      ? Math.round(((product.compareAtUsd - product.priceUsd) / product.compareAtUsd) * 100)
      : 0;

  const avgDisplayRating = useMemo(() => {
    if (reviews.length === 0) return product.rating;
    const sum = reviews.reduce((s, r) => s + r.rating, 0);
    return Number(((product.rating * 4 + sum) / (4 + reviews.length)).toFixed(1));
  }, [reviews, product.rating]);

  const handleAddToBag = () => {
    addToCart(product.id, activeVariant.id, quantity);
  };

  const handleBuyNow = () => {
    addToCart(product.id, activeVariant.id, quantity, true);
    openCartDrawer('checkout');
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !comment.trim()) {
      setReviewError('Please enter your name and a brief review.');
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

  const scrollToReviews = () => {
    const el = document.getElementById('product-reviews');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-20 lg:pb-0">
      {/* Breadcrumb Bar */}
      <div className="border-b border-line bg-pearl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center gap-2 text-xs text-espresso-muted overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => onNavigateHome('All')}
            className="hover:text-espresso transition-colors cursor-pointer"
          >
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-espresso-subtle shrink-0" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onNavigateHome(product.niche)}
            className="hover:text-espresso transition-colors cursor-pointer"
          >
            {product.niche}
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-espresso-subtle shrink-0" aria-hidden="true" />
          <span className="text-espresso font-medium truncate">{product.title}</span>
        </div>
      </div>

      {/* Main Two-Column Product Stage */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Sticky Gallery (7 cols) */}
          <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
            <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-pearl-deep border border-line">
              <StoreImage
                src={activeImage || product.image}
                alt={product.imageAlt}
                label={product.title}
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
              {product.highlight && (
                <span className="absolute top-4 left-4 text-xs font-medium bg-surface/92 text-espresso px-2.5 py-1 rounded-sm">
                  {product.highlight}
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-3" role="list" aria-label="Product image gallery">
                {gallery.map((imgUrl, idx) => {
                  const selected = (activeImage || product.image) === imgUrl;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(imgUrl)}
                      aria-label={`View gallery photo ${idx + 1}`}
                      aria-pressed={selected}
                      className={`aspect-[4/3] rounded-md overflow-hidden bg-pearl-deep border transition-all cursor-pointer ${
                        selected
                          ? 'border-teal-brand ring-2 ring-teal-brand/25'
                          : 'border-line opacity-80 hover:opacity-100'
                      }`}
                    >
                      <StoreImage
                        src={imgUrl}
                        alt={`${product.title} view ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Contiguous Purchase Module (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <button
                type="button"
                onClick={() => onNavigateHome(product.niche)}
                className="text-xs font-medium text-teal-brand hover:underline cursor-pointer"
              >
                {product.niche}
              </button>

              <h1 className="font-display text-3xl sm:text-4xl font-medium text-espresso tracking-tight leading-tight mt-1.5">
                {product.title}
              </h1>

              <div className="flex items-center gap-3 mt-3 text-xs text-espresso-muted">
                <button
                  type="button"
                  onClick={scrollToReviews}
                  className="inline-flex items-center gap-1.5 hover:text-espresso transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.round(avgDisplayRating)
                            ? 'fill-teal-brand text-teal-brand'
                            : 'text-line'
                        }`}
                      />
                    ))}
                  </span>
                  <span className="tabular-nums font-medium text-espresso">
                    {avgDisplayRating.toFixed(1)}
                  </span>
                  <span className="underline underline-offset-2 tabular-nums">
                    ({product.reviewCount + reviews.length} reviews)
                  </span>
                </button>
              </div>
            </div>

            {/* Pricing Row */}
            <div className="flex items-baseline gap-3 pb-5 border-b border-line tabular-nums">
              <span className="text-2xl font-semibold text-espresso">
                {formatPrice(product.priceUsd)}
              </span>
              {product.compareAtUsd && (
                <>
                  <span className="text-base text-espresso-subtle line-through">
                    {formatPrice(product.compareAtUsd)}
                  </span>
                  <span className="text-xs font-medium text-teal-brand">
                    Save {savingsPercent}%
                  </span>
                </>
              )}
              <span className="ml-auto text-xs font-medium text-espresso-muted">
                {activeVariant.stock > 0
                  ? activeVariant.stock <= 10
                    ? `Only ${activeVariant.stock} left`
                    : `In stock · ${activeVariant.stock} ready`
                  : 'Out of stock'}
              </span>
            </div>

            {/* Narrative */}
            <p className="text-[15px] leading-relaxed text-espresso-muted">
              {product.description}
            </p>

            {/* Finish Swatch Selector */}
            <div className="space-y-2.5">
              <div className="text-xs text-espresso-muted">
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
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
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

            {/* Quantity & Action Buttons */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-line rounded-md bg-surface">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-3 text-espresso-muted hover:text-espresso cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-9 text-center text-sm font-medium tabular-nums text-espresso">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, activeVariant.stock), q + 1))}
                    aria-label="Increase quantity"
                    className="p-3 text-espresso-muted hover:text-espresso cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={activeVariant.stock <= 0}
                  onClick={handleAddToBag}
                  className="flex-1 py-3 px-6 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover disabled:opacity-50 transition-colors cursor-pointer tabular-nums"
                >
                  Add to Bag · {formatPrice(product.priceUsd * quantity)}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`p-3 rounded-md border transition-colors cursor-pointer ${
                    saved
                      ? 'border-teal-brand bg-teal-wash/60 text-teal-brand'
                      : 'border-line bg-surface text-espresso-muted hover:text-espresso'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${saved ? 'fill-teal-brand' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                disabled={activeVariant.stock <= 0}
                onClick={handleBuyNow}
                className="w-full py-3 px-6 rounded-md border border-espresso bg-espresso text-pearl text-sm font-medium hover:bg-espresso/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Buy It Now
              </button>
            </div>

            {/* Regional Shipping Callout */}
            <div className="bg-surface border border-line rounded-lg p-4 space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <Globe className="w-4 h-4 text-teal-brand shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium text-espresso">
                    Tracked delivery to {regionCfg.label} · {regionCfg.standardDays}
                  </p>
                  <p className="text-espresso-muted mt-0.5">
                    Free standard shipping over{' '}
                    <span className="tabular-nums font-medium text-espresso">
                      {formatPrice(regionCfg.freeThresholdUsd)}
                    </span>
                    . Express air arrives in {regionCfg.expressDays}.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-2 border-t border-line text-espresso-muted">
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5 text-teal-brand" aria-hidden="true" />
                  30-day calm returns
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-brand" aria-hidden="true" />
                  Breakage replacement guarantee
                </span>
                <button
                  type="button"
                  onClick={() => openInfoModal('shipping')}
                  className="text-teal-brand underline underline-offset-2 cursor-pointer ml-auto"
                >
                  Shipping details
                </button>
              </div>
            </div>

            {/* Specifications Accordions */}
            <div className="border-t border-line divide-y divide-line">
              {[
                {
                  id: 'specs' as const,
                  title: 'Dimensions & Materials',
                  body: `${product.dimensions}. Crafted from ${product.materials.toLowerCase()}.`,
                },
                {
                  id: 'care' as const,
                  title: 'Care & Maintenance',
                  body: product.care,
                },
                {
                  id: 'shipping' as const,
                  title: 'Dispatch & 30-Day Returns',
                  body: `${product.dispatchNote} Unused items may be returned within 30 days of delivery. Damaged parcels are replaced immediately at zero cost.`,
                },
              ].map((acc) => {
                const isOpen = openAccordion === acc.id;
                return (
                  <div key={acc.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? null : acc.id)}
                      aria-expanded={isOpen}
                      className="w-full py-4 flex items-center justify-between text-left text-sm font-medium text-espresso cursor-pointer"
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
      </section>

      {/* Customer Reviews Section */}
      <section id="product-reviews" className="border-t border-line bg-surface py-14 sm:py-16 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
            {/* Summary + List */}
            <div className="lg:col-span-7 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-line">
                <div>
                  <p className="text-xs font-medium text-teal-brand mb-1">Verified Feedback</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-espresso">
                    Customer Reviews
                  </h2>
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="font-display text-4xl font-medium text-espresso">
                    {avgDisplayRating.toFixed(1)}
                  </span>
                  <div className="text-xs text-espresso-muted">
                    <div className="flex items-center gap-0.5 mb-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5 fill-teal-brand text-teal-brand"
                        />
                      ))}
                    </div>
                    <span>{product.reviewCount + reviews.length} ratings worldwide</span>
                  </div>
                </div>
              </div>

              {reviews.length === 0 ? (
                <p className="text-sm text-espresso-muted">
                  No written notes yet for this piece—be the first to share how it looks in your home.
                </p>
              ) : (
                <div className="divide-y divide-line">
                  {reviews.map((rev) => (
                    <article key={rev.id} className="py-5 first:pt-0">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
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
                      <p className="text-sm text-espresso leading-relaxed mt-2.5">
                        {rev.comment}
                      </p>
                      <p className="text-xs text-espresso-muted mt-2">
                        {rev.author} · {rev.location}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Write a Review Card */}
            <form
              onSubmit={handleReviewSubmit}
              className="lg:col-span-5 bg-pearl border border-line rounded-lg p-6 sm:p-7 space-y-4 self-start"
            >
              <div>
                <h3 className="font-display text-xl font-medium text-espresso">Write a review</h3>
                <p className="text-xs text-espresso-muted mt-1">
                  Share finish quality, packaging, or delivery timing with future buyers.
                </p>
              </div>

              <div>
                <label className="block text-xs text-espresso-muted mb-1.5">Your rating</label>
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
                <label htmlFor="pdp-rev-author" className="block text-xs text-espresso-muted mb-1">
                  Name *
                </label>
                <input
                  id="pdp-rev-author"
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Elena K."
                  className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md text-espresso"
                />
              </div>

              <div>
                <label htmlFor="pdp-rev-location" className="block text-xs text-espresso-muted mb-1">
                  City / Country (optional)
                </label>
                <input
                  id="pdp-rev-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Zurich, Switzerland"
                  className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md text-espresso"
                />
              </div>

              <div>
                <label htmlFor="pdp-rev-comment" className="block text-xs text-espresso-muted mb-1">
                  Review *
                </label>
                <textarea
                  id="pdp-rev-comment"
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How does it feel in your space?"
                  className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md text-espresso resize-none"
                />
              </div>

              {reviewError && <p className="text-xs text-[#9B3B2E]">{reviewError}</p>}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-md bg-espresso text-pearl text-sm font-medium hover:bg-espresso/90 transition-colors cursor-pointer"
              >
                Post Review
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Related Products Row */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-line bg-pearl py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-medium text-teal-brand mb-1">You May Also Like</p>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-espresso">
                  Pair it thoughtfully
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateHome(product.niche)}
                className="text-xs font-medium text-espresso underline underline-offset-4 hover:text-teal-brand cursor-pointer whitespace-nowrap"
              >
                View {product.niche}
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {relatedProducts.map((rel) => (
                <article
                  key={rel.id}
                  className="group flex flex-col bg-surface rounded-lg border border-line overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onNavigateProduct(rel.slug)}
                    className="aspect-[4/3] w-full overflow-hidden bg-pearl-deep cursor-pointer"
                  >
                    <StoreImage
                      src={rel.image}
                      alt={rel.imageAlt}
                      label={rel.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </button>
                  <div className="p-3 sm:p-4 flex flex-col flex-1">
                    <p className="text-[11px] text-espresso-muted truncate">{rel.niche}</p>
                    <button
                      type="button"
                      onClick={() => onNavigateProduct(rel.slug)}
                      className="text-left mt-1 cursor-pointer"
                    >
                      <h3 className="font-display text-sm sm:text-base font-medium text-espresso group-hover:text-teal-brand transition-colors leading-snug line-clamp-2">
                        {rel.title}
                      </h3>
                    </button>
                    <div className="mt-auto pt-2.5 sm:pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 tabular-nums">
                      <span className="text-sm font-semibold text-espresso">
                        {formatPrice(rel.priceUsd)}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(rel.id, rel.variants[0]?.id ?? 'default', 1)}
                        className="text-left sm:text-right text-xs font-medium text-teal-brand hover:underline cursor-pointer"
                      >
                        Quick Add
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Mobile Sticky Buy Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-sm border-t border-line px-4 py-3 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-espresso-muted truncate">{product.title}</p>
          <p className="text-sm font-semibold text-espresso tabular-nums">
            {formatPrice(product.priceUsd * quantity)}
          </p>
        </div>
        <button
          type="button"
          disabled={activeVariant.stock <= 0}
          onClick={handleAddToBag}
          className="px-5 py-2.5 rounded-md bg-teal-brand text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          Add to Bag
        </button>
      </div>
    </div>
  );
}
