import React, { useMemo, useState } from 'react';
import { Heart, Search, Star, X } from 'lucide-react';
import { BUNDLE_PRODUCT_IDS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Product, SortOption } from '../types/store';
import { StoreImage } from './StoreImage';

interface ProductCatalogProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectProduct: (slug: string) => void;
}

function ProductCard({
  product,
  onSelectProduct,
}: {
  product: Product;
  onSelectProduct: (slug: string) => void;
}) {
  const {
    formatPrice,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useStore();

  const [activeVariantId, setActiveVariantId] = useState(product.variants[0]?.id ?? '');
  const activeVariant =
    product.variants.find((v) => v.id === activeVariantId) ?? product.variants[0];
  const saved = isWishlisted(product.id);

  return (
    <article className="group flex flex-col bg-surface rounded-lg border border-line overflow-hidden transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgba(44,34,30,0.12)]">
      {/* Image Stage */}
      <div className="relative aspect-[4/3] w-full bg-pearl-deep overflow-hidden">
        <button
          type="button"
          onClick={() => onSelectProduct(product.slug)}
          className="block w-full h-full cursor-pointer text-left"
          aria-label={`View full page for ${product.title}`}
        >
          <StoreImage
            src={product.image}
            alt={product.imageAlt}
            label={product.title}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          className="absolute top-2 right-2 sm:top-3 sm:right-3 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-surface/90 backdrop-blur-sm flex items-center justify-center text-espresso-muted hover:text-teal-brand transition-colors cursor-pointer"
        >
          <Heart
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${saved ? 'fill-teal-brand text-teal-brand' : ''}`}
          />
        </button>

        {product.highlight && (
          <span className="absolute top-2 left-2 sm:top-3 sm:left-3 text-[10px] sm:text-[11px] font-medium tracking-wide bg-surface/92 text-espresso px-1.5 sm:px-2 py-0.5 rounded-sm">
            {product.highlight}
          </span>
        )}
      </div>

      {/* Product Metadata */}
      <div className="flex flex-col flex-1 p-3 sm:p-5">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-espresso-muted mb-1 sm:mb-1.5">
          <span className="truncate">{product.niche}</span>
          <span className="inline-flex items-center gap-0.5 sm:gap-1 tabular-nums shrink-0">
            <Star className="w-3 h-3 fill-teal-brand text-teal-brand" aria-hidden="true" />
            <span>{product.rating.toFixed(1)}</span>
            <span className="hidden sm:inline text-espresso-subtle">({product.reviewCount})</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectProduct(product.slug)}
          className="text-left cursor-pointer"
        >
          <h3 className="font-display text-sm sm:text-lg font-medium text-espresso group-hover:text-teal-brand transition-colors leading-snug line-clamp-2">
            {product.title}
          </h3>
        </button>

        <p className="hidden sm:block text-sm text-espresso-muted mt-1 leading-relaxed line-clamp-2">
          {product.tagline}
        </p>

        {/* Finish Swatches */}
        <div className="flex items-center gap-2 mt-2.5 sm:mt-4">
          <div className="flex items-center gap-1.5" role="group" aria-label={`Finishes for ${product.title}`}>
            {product.variants.map((variant) => {
              const selected = variant.id === activeVariant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setActiveVariantId(variant.id)}
                  title={variant.name}
                  aria-label={`${variant.name} finish`}
                  aria-pressed={selected}
                  className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full transition-transform cursor-pointer border ${
                    selected
                      ? 'ring-2 ring-teal-brand ring-offset-1 sm:ring-offset-2 ring-offset-surface border-transparent scale-105'
                      : 'border-espresso/15 hover:scale-105'
                  }`}
                  style={{ backgroundColor: variant.hex }}
                />
              );
            })}
          </div>
          <span className="hidden sm:inline text-xs text-espresso-subtle truncate">{activeVariant.name}</span>
        </div>

        {/* Aligned Price & Action Baseline */}
        <div className="mt-auto pt-3 sm:pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 border-t border-line/70">
          <div className="flex items-baseline gap-1.5 sm:gap-2 tabular-nums">
            <span className="text-sm sm:text-base font-semibold text-espresso">
              {formatPrice(product.priceUsd)}
            </span>
            {product.compareAtUsd && (
              <span className="text-[11px] sm:text-xs text-espresso-subtle line-through">
                {formatPrice(product.compareAtUsd)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => addToCart(product.id, activeVariant.id, 1)}
            className="w-full sm:w-auto px-3 sm:px-4 py-1.5 sm:py-2 rounded-md border border-teal-brand text-teal-brand text-[11px] sm:text-xs font-medium hover:bg-teal-brand hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Quick Add
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCatalog({ searchInputRef, onSelectProduct }: ProductCatalogProps) {
  const {
    collections,
    products,
    catalogLoading,
    nicheFilter,
    setNicheFilter,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    formatPrice,
    addStarterBundle,
  } = useStore();

  const nicheTabs = useMemo(
    () => ['All', ...collections.map((c) => c.name)],
    [collections]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesNiche = nicheFilter === 'All' || p.niche === nicheFilter;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.niche.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.materials.toLowerCase().includes(q);
      return matchesNiche && matchesQuery;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.priceUsd - b.priceUsd);
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.priceUsd - a.priceUsd);
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    return sorted;
  }, [products, nicheFilter, searchQuery, sortBy]);

  const bundleBaseUsd = useMemo(() => {
    const preferred = BUNDLE_PRODUCT_IDS.map((id) => products.find((item) => item.id === id)).filter(
      (p): p is Product => Boolean(p)
    );
    const chosen = preferred.length >= 2 ? preferred : products.slice(0, 3);
    return chosen.reduce((sum, item) => sum + item.priceUsd, 0);
  }, [products]);
  const bundleDiscountedUsd = bundleBaseUsd * 0.88;

  return (
    <section id="collection" className="py-14 sm:py-20 scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-teal-brand mb-1.5">Signature Collection</p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-espresso tracking-tight">
              Essentials across {collections.length} {collections.length === 1 ? 'collection' : 'collections'}
            </h2>
          </div>
          <p className="text-sm text-espresso-muted tabular-nums">
            {catalogLoading ? 'Updating collection...' : `Showing ${filteredProducts.length} of ${products.length} pieces`}
          </p>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-8 border-b border-line">
          {/* Interactive Segmented Niche Filter */}
          <div
            className="flex items-center gap-1 p-1 bg-pearl-deep rounded-lg overflow-x-auto"
            role="tablist"
            aria-label="Filter products by collection"
          >
            {nicheTabs.map((tab) => {
              const active = nicheFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setNicheFilter(tab)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-surface text-espresso shadow-xs'
                      : 'text-espresso-muted hover:text-espresso'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-espresso-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vases, kettle, walnut..."
                aria-label="Search collection"
                className="w-full pl-9 pr-8 py-2 bg-surface border border-line rounded-md text-sm text-espresso placeholder:text-espresso-subtle focus:border-teal-brand"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-espresso-subtle hover:text-espresso cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs text-espresso-muted shrink-0">
              <span className="sr-only sm:not-sr-only">Sort</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full sm:w-auto px-3 py-2 bg-surface border border-line rounded-md text-sm text-espresso cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to high</option>
                <option value="price-desc">Price: High to low</option>
                <option value="rating">Highest rated</option>
              </select>
            </label>
          </div>
        </div>

        {/* Product Grid or Empty Recovery State */}
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-surface border border-line rounded-lg px-6">
            <h3 className="font-display text-xl font-medium text-espresso mb-2">
              No pieces matched your search
            </h3>
            <p className="text-sm text-espresso-muted mb-5">
              Try clearing your filter or searching for materials like stoneware, walnut, or linen.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setNicheFilter('All');
              }}
              className="px-5 py-2.5 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        )}

        {/* Curated Multi-Niche Bundle Band */}
        <div className="mt-14 bg-teal-wash/60 border border-teal-line rounded-lg p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-teal-brand mb-1.5">
              Curated Starter Set · Save 12%
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-medium text-espresso tracking-tight">
              The Calm Home Trio
            </h3>
            <p className="text-sm text-espresso-muted mt-2 leading-relaxed">
              Pair three bestsellers—the Arca Fluted Stoneware Vases, Nori Gooseneck Pour-Over Kettle, and Vesper Bergamot &amp; Cedar Diffuser—with code <span className="font-medium text-espresso">ALDERSET12</span> applied automatically in your bag.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-5 shrink-0">
            <div className="tabular-nums">
              <div className="text-xs text-espresso-muted">Set price (3 pieces)</div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-display font-medium text-espresso">
                  {formatPrice(bundleDiscountedUsd)}
                </span>
                <span className="text-sm text-espresso-subtle line-through">
                  {formatPrice(bundleBaseUsd)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={addStarterBundle}
              className="px-6 py-3 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add Set to Bag
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
