// User and Authentication Types
export interface User {
  id: string;
  email: string;
  role: "SUPER_ADMIN" | "STORE_OWNER" | "CUSTOMER";
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  store?: {
    id: string;
    name: string;
    subdomain: string;
  };
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  storeName?: string;
}

// Store Types
export interface Store {
  id: string;
  name: string;
  subdomain: string;
  customDomain?: string;
  ownerId: string;
  status: "ACTIVE" | "SUSPENDED" | "PENDING";
  subscriptionId?: string;
  themeId?: string;
  createdAt: string;
  updatedAt: string;
}

// Product Types
export interface Product {
  id: string;
  storeId: string;
  title: string;
  description?: string;
  slug: string;
  status: "DRAFT" | "ACTIVE" | "HIDDEN" | "ARCHIVED";
  categoryId?: string;
  category?: Category;
  variants: ProductVariant[];
  images: ProductImage[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  title: string;
  price: number;
  compareAtPrice?: number;
  inventory: number;
  options: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  altText?: string;
  position: number;
  createdAt: string;
}

export interface Category {
  id: string;
  storeId: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  createdAt: string;
}

export interface Collection {
  id: string;
  storeId: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  createdAt: string;
  products?: any[];
  _count?: {
    products: number;
  };
}

// Order Types
export interface Order {
  id: string;
  orderNumber: string;
  storeId: string;
  customerId?: string;
  customer?: Customer;
  status: "PENDING" | "PAID" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "REFUNDED";
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED";
  paymentMethod: "STRIPE" | "KHALTI" | "ESEWA" | "COD";
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  notes?: string;
  shippingAddress: Address;
  billingAddress: Address;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  variantId: string;
  variant?: ProductVariant;
  quantity: number;
  price: number;
  total: number;
}

export interface Address {
  firstName: string;
  lastName: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

// Customer Types
export interface Customer {
  id: string;
  storeId: string;
  userId?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  tags: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Cart Types
export interface CartItem {
  id: string;
  productId: string;
  variantId: string;
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  total: number;
}

// Discount Types
export interface Discount {
  id: string;
  storeId: string;
  code: string;
  type: "PERCENTAGE" | "FIXED" | "FREE_SHIPPING";
  value: number;
  minPurchase?: number;
  maxUses?: number;
  usedCount: number;
  autoApply: boolean;
  startsAt?: string;
  endsAt?: string;
  createdAt: string;
}

// Theme Types
export interface Theme {
  id: string;
  name: string;
  description?: string;
  previewUrl?: string;
  isDefault: boolean;
  config: Record<string, any>;
  createdAt: string;
}

export interface ThemeSettings {
  id: string;
  storeId: string;
  storeName?: string;
  heroImage?: string;
  colors: {
    primary?: string;
    secondary?: string;
    accent?: string;
  };
  customCSS?: string;
  config: Record<string, any>;
  updatedAt: string;
}

// Analytics Types
export interface AnalyticsOverview {
  totalSales: number;
  totalOrders: number;
  totalCustomers: number;
  conversionRate: number;
  averageOrderValue: number;
}

export interface SalesData {
  date: string;
  revenue: number;
  orderCount: number;
}

export interface TrendingProduct {
  productId: string;
  productTitle: string;
  productSlug: string;
  totalSales: number;
  orderCount: number;
  revenue: number;
}

// Wishlist Types
export interface WishlistItem {
  id: string;
  customerId: string;
  productId: string;
  product: Product;
  createdAt: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
    field?: string;
  };
  message?: string;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  hasNext: boolean;
}

// Subscription Types
export interface Subscription {
  id: string;
  storeId: string;
  tier: "FREE" | "BASIC" | "PRO";
  status: "ACTIVE" | "PAST_DUE" | "CANCELLED" | "TRIALING";
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPlan {
  tier: "FREE" | "BASIC" | "PRO";
  name: string;
  price: number;
  features: {
    maxProducts: number;
    maxOrders: number;
    maxStorage: number;
    advancedAnalytics: boolean;
    customThemes: boolean;
    aiFeatures: boolean;
    customDomain: boolean;
    prioritySupport: boolean;
  };
}
