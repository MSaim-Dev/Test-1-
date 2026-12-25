import { Heart, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { StoreImage } from './StoreImage';

interface WishlistDrawerProps {
  onSelectProduct: (slug: string) => void;
}

export function WishlistDrawer({ onSelectProduct }: WishlistDrawerProps) {
  const {
    products,
    wishlistDrawerOpen,
    closeWishlistDrawer,
    wishlist,
    toggleWishlist,
    addToCart,
    formatPrice,
    openCartDrawer,
  } = useStore();

  if (!wishlistDrawerOpen) return null;

  const savedProducts = wishlist
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const moveToBag = (productId: string, defaultVariantId: string) => {
    addToCart(productId, defaultVariantId, 1, true);
    toggleWishlist(productId);
    openCartDrawer('bag');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-espresso/40 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Saved wishlist"
      onClick={closeWishlistDrawer}
    >
      <div
        className="w-full max-w-md bg-surface h-full flex flex-col border-l border-line shadow-2xl animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <h2 className="font-display text-xl font-medium text-espresso">
            Wishlist ({savedProducts.length})
          </h2>
          <button
            type="button"
            onClick={closeWishlistDrawer}
            aria-label="Close wishlist"
            className="p-2 text-espresso-muted hover:text-espresso cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {savedProducts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
            <Heart className="w-10 h-10 text-espresso-subtle/50 mb-4" strokeWidth={1.25} />
            <h3 className="font-display text-xl font-medium text-espresso mb-2">
              Nothing saved yet
            </h3>
            <p className="text-sm text-espresso-muted mb-6 max-w-xs">
              Tap the heart icon on any piece to keep a quiet list of favorites for later.
            </p>
            <button
              type="button"
              onClick={closeWishlistDrawer}
              className="px-6 py-2.5 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors cursor-pointer"
            >
              Browse Collection
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-5">
            <ul className="divide-y divide-line">
              {savedProducts.map((product) => (
                <li key={product.id} className="py-4 flex gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      closeWishlistDrawer();
                      onSelectProduct(product.slug);
                    }}
                    className="w-20 h-20 rounded-md overflow-hidden bg-pearl-deep shrink-0 cursor-pointer"
                  >
                    <StoreImage
                      src={product.image}
                      alt={product.imageAlt}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          closeWishlistDrawer();
                          onSelectProduct(product.slug);
                        }}
                        className="text-left min-w-0 cursor-pointer group"
                      >
                        <p className="text-xs text-espresso-muted">{product.niche}</p>
                        <h3 className="text-sm font-medium text-espresso group-hover:text-teal-brand transition-colors mt-0.5 truncate">
                          {product.title}
                        </h3>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product.id)}
                        aria-label={`Remove ${product.title} from wishlist`}
                        className="text-espresso-subtle hover:text-[#9B3B2E] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold tabular-nums text-espresso">
                        {formatPrice(product.priceUsd)}
                      </span>
                      <button
                        type="button"
                        onClick={() => moveToBag(product.id, product.variants[0].id)}
                        className="px-3.5 py-1.5 rounded-md border border-teal-brand text-teal-brand text-xs font-medium hover:bg-teal-brand hover:text-white transition-colors cursor-pointer"
                      >
                        Move to Bag
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
