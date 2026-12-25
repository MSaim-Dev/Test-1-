export type Niche = string;

export type NicheFilter = string;

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY';

export type ShippingRegionCode = 'NA' | 'EU' | 'UK' | 'APAC' | 'ME' | 'ROW';

export type ShippingSpeed = 'standard' | 'express';

export type PaymentMethod = 'card' | 'cod';

export type OrderStage = 0 | 1 | 2 | 3;

export type InfoModalKey = 'shipping' | 'returns' | 'faq' | 'contact' | null;

export interface StoreCollection {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  visible: boolean;
}

export interface CurrencyConfig {
  code: CurrencyCode;
  label: string;
  symbol: string;
  rate: number;
  decimals: number;
}

export interface ShippingRegionConfig {
  code: ShippingRegionCode;
  label: string;
  countriesHint: string;
  standardUsd: number;
  expressUsd: number;
  freeThresholdUsd: number;
  standardDays: string;
  expressDays: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  hex: string;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  collectionId: string;
  niche: string;
  title: string;
  tagline: string;
  description: string;
  priceUsd: number;
  compareAtUsd?: number | null;
  image: string;
  imageAlt: string;
  highlight?: 'Bestseller' | 'New' | null;
  active: boolean;
  rating: number;
  reviewCount: number;
  variants: ProductVariant[];
  dimensions: string;
  materials: string;
  care: string;
  dispatchNote: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  location: string;
  rating: number;
  comment: string;
  date: string;
}

export interface OrderLineItem {
  productId: string;
  title: string;
  variantName: string;
  image: string;
  quantity: number;
  unitPriceFormatted: string;
  lineTotalFormatted: string;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  createdAtMs: number;
  customerName: string;
  customerEmail: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  regionCode: ShippingRegionCode;
  regionLabel: string;
  shippingSpeed: ShippingSpeed;
  estimatedWindow: string;
  paymentMethod: PaymentMethod;
  currencyCode: CurrencyCode;
  items: OrderLineItem[];
  subtotalFormatted: string;
  discountFormatted?: string | null;
  promoCode?: string | null;
  shippingFormatted: string;
  totalFormatted: string;
  stage: OrderStage;
  carrierName: string;
  trackingNumber: string;
}

export interface ToastMessage {
  id: string;
  text: string;
}
