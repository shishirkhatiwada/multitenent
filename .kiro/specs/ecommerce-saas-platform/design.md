# Design Document

## Overview

This document outlines the technical design for a multi-tenant eCommerce SaaS platform similar to Shopify/Blanxer. The platform uses subdomain-based multi-tenancy, enabling users to create and manage independent online stores. The architecture follows a microservices-inspired approach with clear separation between frontend (Next.js 15), backend (Express.js), and data layers (PostgreSQL + MongoDB).

### Technology Stack

**Frontend:**
- Next.js 15 (App Router)
- Tailwind CSS + ShadCN UI
- Zustand (state management)
- React Hook Form + Zod (form validation)

**Backend:**
- Express.js (Node.js)
- Prisma (PostgreSQL ORM)
- Mongoose (MongoDB ODM)
- JWT (authentication)

**Databases:**
- PostgreSQL: Core SaaS data (stores, users, products, orders, subscriptions)
- MongoDB: Logs, analytics events, session tokens, AI caching, activity history

**Storage & Services:**
- Cloudinary/UploadThing (file storage)
- Stripe (payments & subscriptions)
- Khalti/eSewa (regional payments)
- Groq API (AI features - fast inference)

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer                             │
│  ┌──────────────────┐         ┌──────────────────┐         │
│  │   Storefront     │         │    Dashboard     │         │
│  │   (Next.js)      │         │    (Next.js)     │         │
│  └──────────────────┘         └──────────────────┘         │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Gateway / Router                       │
│              (Subdomain Detection Middleware)                │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Express.js Backend                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Auth Service │  │Product Service│  │Order Service │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │Payment Svc   │  │Analytics Svc │  │  AI Service  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            │
                ┌───────────┴───────────┐
                ▼                       ▼
    ┌──────────────────┐    ┌──────────────────┐
    │   PostgreSQL     │    │     MongoDB      │
    │  (Prisma ORM)    │    │  (Mongoose ODM)  │
    └──────────────────┘    └──────────────────┘
```

### Multi-Tenancy Strategy

**Subdomain-based Isolation:**
- Each store gets a unique subdomain: `{storeName}.myapp.com`
- Middleware extracts subdomain and resolves to `storeId`
- All database queries automatically filtered by `storeId`
- Super admin bypasses tenant filtering

**Request Flow:**
1. Request arrives at `shishir.myapp.com/api/products`
2. Subdomain middleware extracts `shishir`
3. Lookup store by subdomain → get `storeId`
4. Attach `storeId` to request context
5. All subsequent queries filter by `storeId`

### API Versioning

All APIs follow the pattern: `/api/v1/{resource}`

**Namespaces:**
- `/api/v1/auth/*` - Authentication endpoints
- `/api/v1/stores/*` - Store management
- `/api/v1/products/*` - Product CRUD
- `/api/v1/orders/*` - Order management
- `/api/v1/customers/*` - Customer management
- `/api/v1/analytics/*` - Analytics data
- `/api/v1/themes/*` - Theme customization
- `/api/v1/payments/*` - Payment processing
- `/api/v1/admin/*` - Super admin endpoints

## Components and Interfaces

### Backend Architecture

#### Folder Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── database.ts          # Prisma & Mongoose connections
│   │   ├── env.ts                # Environment variables
│   │   └── constants.ts          # App constants
│   ├── middleware/
│   │   ├── auth.middleware.ts    # JWT validation
│   │   ├── tenant.middleware.ts  # Multi-tenancy
│   │   ├── rbac.middleware.ts    # Role-based access
│   │   ├── validation.middleware.ts
│   │   └── error.middleware.ts
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.routes.ts
│   │   │   └── auth.validation.ts
│   │   ├── stores/
│   │   │   ├── stores.controller.ts
│   │   │   ├── stores.service.ts
│   │   │   ├── stores.routes.ts
│   │   │   └── stores.validation.ts
│   │   ├── products/
│   │   │   ├── products.controller.ts
│   │   │   ├── products.service.ts
│   │   │   ├── products.repository.ts
│   │   │   ├── products.routes.ts
│   │   │   └── products.validation.ts
│   │   ├── orders/
│   │   ├── customers/
│   │   ├── payments/
│   │   ├── analytics/
│   │   ├── themes/
│   │   ├── discounts/
│   │   └── admin/
│   ├── models/
│   │   ├── prisma/
│   │   │   └── schema.prisma
│   │   └── mongodb/
│   │       ├── ActivityLog.ts
│   │       ├── AnalyticsEvent.ts
│   │       ├── Session.ts
│   │       └── AICache.ts
│   ├── services/
│   │   ├── email.service.ts
│   │   ├── storage.service.ts
│   │   ├── ai.service.ts
│   │   └── payment.service.ts
│   ├── utils/
│   │   ├── jwt.util.ts
│   │   ├── encryption.util.ts
│   │   ├── validators.util.ts
│   │   └── response.util.ts
│   ├── types/
│   │   ├── express.d.ts
│   │   └── index.ts
│   └── app.ts
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── tests/
└── package.json
```

#### Key Middleware

**1. Tenant Middleware (`tenant.middleware.ts`)**
```typescript
interface TenantContext {
  storeId: string;
  subdomain: string;
  store: Store;
}

// Extracts subdomain, resolves store, attaches to req.tenant
```

**2. Auth Middleware (`auth.middleware.ts`)**
```typescript
interface AuthContext {
  userId: string;
  role: 'SUPER_ADMIN' | 'STORE_OWNER' | 'CUSTOMER';
  storeId?: string;
}

// Validates JWT, attaches user info to req.user
```

**3. RBAC Middleware (`rbac.middleware.ts`)**
```typescript
// Checks if user has required role/permissions
// Usage: rbac(['STORE_OWNER', 'SUPER_ADMIN'])
```

#### Service Layer Pattern

Each module follows this pattern:

**Controller** → **Service** → **Repository** → **Database**

- **Controller**: HTTP request/response handling
- **Service**: Business logic
- **Repository**: Data access abstraction
- **Database**: Prisma/Mongoose queries

### Frontend Architecture

#### Folder Structure

```
frontend/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── register/
│   │   └── forgot-password/
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx              # Dashboard home
│   │   ├── products/
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   └── [id]/edit/page.tsx
│   │   ├── orders/
│   │   ├── customers/
│   │   ├── analytics/
│   │   ├── discounts/
│   │   ├── themes/
│   │   └── settings/
│   ├── (storefront)/
│   │   ├── layout.tsx
│   │   ├── page.tsx              # Home
│   │   ├── products/
│   │   │   ├── page.tsx
│   │   │   └── [slug]/page.tsx
│   │   ├── collections/
│   │   ├── cart/
│   │   ├── checkout/
│   │   └── account/
│   ├── (admin)/
│   │   ├── layout.tsx
│   │   ├── stores/
│   │   ├── analytics/
│   │   └── settings/
│   └── api/
│       └── webhooks/
│           └── stripe/route.ts
├── components/
│   ├── ui/                       # ShadCN components
│   ├── dashboard/
│   │   ├── Sidebar.tsx
│   │   ├── Topbar.tsx
│   │   ├── ProductForm.tsx
│   │   ├── OrderTable.tsx
│   │   └── AnalyticsChart.tsx
│   ├── storefront/
│   │   ├── Header.tsx
│   │   ├── ProductCard.tsx
│   │   ├── CartDrawer.tsx
│   │   └── CheckoutForm.tsx
│   └── shared/
│       ├── ImageUpload.tsx
│       └── RichTextEditor.tsx
├── hooks/
│   ├── useAuth.ts
│   ├── useCart.ts
│   ├── useProducts.ts
│   ├── useOrders.ts
│   └── useAnalytics.ts
├── stores/                       # Zustand stores
│   ├── authStore.ts
│   ├── cartStore.ts
│   └── themeStore.ts
├── lib/
│   ├── api.ts                    # API client
│   ├── utils.ts
│   └── validations.ts
├── types/
│   └── index.ts
└── styles/
    └── globals.css
```

#### Key Hooks

**useAuth**
```typescript
interface UseAuth {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}
```

**useCart**
```typescript
interface UseCart {
  items: CartItem[];
  addItem: (product: Product, variant: Variant) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  total: number;
  clearCart: () => void;
}
```

**useProducts**
```typescript
interface UseProducts {
  products: Product[];
  loading: boolean;
  error: Error | null;
  createProduct: (data: CreateProductDto) => Promise<Product>;
  updateProduct: (id: string, data: UpdateProductDto) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
}
```

## Data Models

### PostgreSQL Schema (Prisma)

```prisma
// Core user and authentication
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  passwordHash  String
  role          Role      @default(STORE_OWNER)
  emailVerified Boolean   @default(false)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  stores        Store[]
  ownedStores   Store[]   @relation("StoreOwner")
}

enum Role {
  SUPER_ADMIN
  STORE_OWNER
  CUSTOMER
}

// Store (tenant)
model Store {
  id              String    @id @default(cuid())
  name            String
  subdomain       String    @unique
  customDomain    String?   @unique
  ownerId         String
  owner           User      @relation("StoreOwner", fields: [ownerId], references: [id])
  status          StoreStatus @default(ACTIVE)
  subscriptionId  String?
  subscription    Subscription?
  themeId         String?
  theme           Theme?    @relation(fields: [themeId], references: [id])
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  products        Product[]
  orders          Order[]
  customers       Customer[]
  categories      Category[]
  collections     Collection[]
  discounts       Discount[]
  themeSettings   ThemeSettings?
}

enum StoreStatus {
  ACTIVE
  SUSPENDED
  PENDING
}

// Product management
model Product {
  id          String    @id @default(cuid())
  storeId     String
  store       Store     @relation(fields: [storeId], references: [id], onDelete: Cascade)
  title       String
  description String?   @db.Text
  slug        String
  status      ProductStatus @default(DRAFT)
  categoryId  String?
  category    Category? @relation(fields: [categoryId], references: [id])
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  variants    ProductVariant[]
  images      ProductImage[]
  collections ProductCollection[]
  
  @@unique([storeId, slug])
  @@index([storeId, status])
}

enum ProductStatus {
  DRAFT
  ACTIVE
  HIDDEN
  ARCHIVED
}

model ProductVariant {
  id          String    @id @default(cuid())
  productId   String
  product     Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  sku         String    @unique
  title       String
  price       Decimal   @db.Decimal(10, 2)
  compareAtPrice Decimal? @db.Decimal(10, 2)
  inventory   Int       @default(0)
  options     Json      // {size: "L", color: "Red"}
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  orderItems  OrderItem[]
  inventoryLogs InventoryLog[]
  
  @@index([productId])
}

model ProductImage {
  id          String    @id @default(cuid())
  productId   String
  product     Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  url         String
  altText     String?
  position    Int       @default(0)
  createdAt   DateTime  @default(now())
  
  @@index([productId])
}

model Category {
  id          String    @id @default(cuid())
  storeId     String
  store       Store     @relation(fields: [storeId], references: [id], onDelete: Cascade)
  name        String
  slug        String
  description String?
  parentId    String?
  parent      Category? @relation("CategoryHierarchy", fields: [parentId], references: [id])
  children    Category[] @relation("CategoryHierarchy")
  createdAt   DateTime  @default(now())
  
  products    Product[]
  
  @@unique([storeId, slug])
  @@index([storeId])
}

model Collection {
  id          String    @id @default(cuid())
  storeId     String
  store       Store     @relation(fields: [storeId], references: [id], onDelete: Cascade)
  name        String
  slug        String
  description String?
  createdAt   DateTime  @default(now())
  
  products    ProductCollection[]
  
  @@unique([storeId, slug])
}

model ProductCollection {
  productId     String
  product       Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  collectionId  String
  collection    Collection @relation(fields: [collectionId], references: [id], onDelete: Cascade)
  position      Int       @default(0)
  
  @@id([productId, collectionId])
}

// Order management
model Order {
  id              String    @id @default(cuid())
  orderNumber     String    @unique
  storeId         String
  store           Store     @relation(fields: [storeId], references: [id])
  customerId      String?
  customer        Customer? @relation(fields: [customerId], references: [id])
  status          OrderStatus @default(PENDING)
  paymentStatus   PaymentStatus @default(PENDING)
  paymentMethod   PaymentMethod
  subtotal        Decimal   @db.Decimal(10, 2)
  discount        Decimal   @db.Decimal(10, 2) @default(0)
  shipping        Decimal   @db.Decimal(10, 2) @default(0)
  tax             Decimal   @db.Decimal(10, 2) @default(0)
  total           Decimal   @db.Decimal(10, 2)
  notes           String?   @db.Text
  shippingAddress Json
  billingAddress  Json
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  items           OrderItem[]
  payments        Payment[]
  refunds         Refund[]
  
  @@index([storeId, status])
  @@index([customerId])
}

enum OrderStatus {
  PENDING
  PAID
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELLED
  REFUNDED
}

enum PaymentStatus {
  PENDING
  PAID
  FAILED
  REFUNDED
  PARTIALLY_REFUNDED
}

enum PaymentMethod {
  STRIPE
  KHALTI
  ESEWA
  COD
}

model OrderItem {
  id          String    @id @default(cuid())
  orderId     String
  order       Order     @relation(fields: [orderId], references: [id], onDelete: Cascade)
  variantId   String
  variant     ProductVariant @relation(fields: [variantId], references: [id])
  quantity    Int
  price       Decimal   @db.Decimal(10, 2)
  total       Decimal   @db.Decimal(10, 2)
  
  @@index([orderId])
}

model Payment {
  id              String    @id @default(cuid())
  orderId         String
  order           Order     @relation(fields: [orderId], references: [id])
  amount          Decimal   @db.Decimal(10, 2)
  method          PaymentMethod
  status          PaymentStatus
  transactionId   String?
  metadata        Json?
  createdAt       DateTime  @default(now())
  
  @@index([orderId])
}

model Refund {
  id          String    @id @default(cuid())
  orderId     String
  order       Order     @relation(fields: [orderId], references: [id])
  amount      Decimal   @db.Decimal(10, 2)
  reason      String?
  status      RefundStatus @default(PENDING)
  createdAt   DateTime  @default(now())
  processedAt DateTime?
  
  @@index([orderId])
}

enum RefundStatus {
  PENDING
  APPROVED
  REJECTED
  COMPLETED
}

// Customer management
model Customer {
  id          String    @id @default(cuid())
  storeId     String
  store       Store     @relation(fields: [storeId], references: [id], onDelete: Cascade)
  userId      String?
  user        User?     @relation(fields: [userId], references: [id])
  email       String
  firstName   String?
  lastName    String?
  phone       String?
  tags        String[]
  notes       String?   @db.Text
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  orders      Order[]
  wishlists   Wishlist[]
  
  @@unique([storeId, email])
  @@index([storeId])
}

model Wishlist {
  id          String    @id @default(cuid())
  customerId  String
  customer    Customer  @relation(fields: [customerId], references: [id], onDelete: Cascade)
  productId   String
  createdAt   DateTime  @default(now())
  
  @@unique([customerId, productId])
}

// Discount management
model Discount {
  id          String    @id @default(cuid())
  storeId     String
  store       Store     @relation(fields: [storeId], references: [id], onDelete: Cascade)
  code        String
  type        DiscountType
  value       Decimal   @db.Decimal(10, 2)
  minPurchase Decimal?  @db.Decimal(10, 2)
  maxUses     Int?
  usedCount   Int       @default(0)
  autoApply   Boolean   @default(false)
  startsAt    DateTime?
  endsAt      DateTime?
  createdAt   DateTime  @default(now())
  
  @@unique([storeId, code])
  @@index([storeId])
}

enum DiscountType {
  PERCENTAGE
  FIXED
  FREE_SHIPPING
}

// Theme management
model Theme {
  id          String    @id @default(cuid())
  name        String
  description String?
  previewUrl  String?
  isDefault   Boolean   @default(false)
  config      Json      // Default theme configuration
  createdAt   DateTime  @default(now())
  
  stores      Store[]
}

model ThemeSettings {
  id          String    @id @default(cuid())
  storeId     String    @unique
  store       Store     @relation(fields: [storeId], references: [id], onDelete: Cascade)
  heroImage   String?
  colors      Json      // {primary: "#000", secondary: "#fff"}
  customCSS   String?   @db.Text
  config      Json      // Theme-specific settings
  updatedAt   DateTime  @updatedAt
}

// Subscription management
model Subscription {
  id              String    @id @default(cuid())
  storeId         String    @unique
  store           Store     @relation(fields: [storeId], references: [id], onDelete: Cascade)
  tier            SubscriptionTier
  stripeCustomerId String?
  stripeSubscriptionId String?
  status          SubscriptionStatus @default(ACTIVE)
  currentPeriodStart DateTime
  currentPeriodEnd   DateTime
  cancelAtPeriodEnd  Boolean @default(false)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
}

enum SubscriptionTier {
  FREE
  BASIC
  PRO
}

enum SubscriptionStatus {
  ACTIVE
  PAST_DUE
  CANCELLED
  TRIALING
}

// Inventory tracking
model InventoryLog {
  id          String    @id @default(cuid())
  variantId   String
  variant     ProductVariant @relation(fields: [variantId], references: [id], onDelete: Cascade)
  change      Int
  reason      String
  userId      String?
  createdAt   DateTime  @default(now())
  
  @@index([variantId])
}

// Platform statistics
model PlatformStats {
  id              String    @id @default(cuid())
  date            DateTime  @unique
  totalStores     Int
  activeStores    Int
  totalRevenue    Decimal   @db.Decimal(12, 2)
  totalOrders     Int
  newStores       Int
  createdAt       DateTime  @default(now())
}
```

### MongoDB Schema (Mongoose)

```typescript
// Session management
interface ISession {
  userId: string;
  storeId?: string;
  refreshToken: string;
  deviceInfo: {
    userAgent: string;
    ip: string;
  };
  expiresAt: Date;
  createdAt: Date;
}

// Activity logging
interface IActivityLog {
  userId: string;
  storeId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  metadata: Record<string, any>;
  ip: string;
  userAgent: string;
  timestamp: Date;
}

// Analytics events
interface IAnalyticsEvent {
  storeId: string;
  eventType: 'page_view' | 'product_view' | 'add_to_cart' | 'purchase' | 'search';
  sessionId: string;
  customerId?: string;
  metadata: {
    productId?: string;
    category?: string;
    searchQuery?: string;
    revenue?: number;
    [key: string]: any;
  };
  timestamp: Date;
}

// Error logging
interface IErrorLog {
  storeId?: string;
  userId?: string;
  errorType: string;
  message: string;
  stack?: string;
  requestUrl: string;
  requestMethod: string;
  requestBody?: any;
  statusCode: number;
  timestamp: Date;
}

// AI cache
interface IAICache {
  storeId: string;
  cacheKey: string;
  prompt: string;
  response: string;
  model: string;
  tokens: number;
  expiresAt: Date;
  createdAt: Date;
}

// Admin audit logs
interface IAdminLog {
  adminId: string;
  action: string;
  targetType: 'store' | 'user' | 'subscription' | 'platform';
  targetId: string;
  changes: Record<string, any>;
  reason?: string;
  timestamp: Date;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Authentication Properties

**Property 1: Token generation for valid credentials**
*For any* valid email and password combination, authentication should return both access token and refresh token
**Validates: Requirements 1.1**

**Property 2: Token refresh round-trip**
*For any* valid refresh token, the token refresh endpoint should issue a new valid access token
**Validates: Requirements 1.2**

**Property 3: Role-based access enforcement**
*For any* protected endpoint and any user without required permissions, access should be denied with 403 status
**Validates: Requirements 1.4**

**Property 4: Super admin universal access**
*For any* store-scoped resource, a user with Super Admin role should have read and write access
**Validates: Requirements 1.5**

### Store Creation Properties

**Property 5: Subdomain uniqueness**
*For any* store name, the generated subdomain should be unique across all existing stores
**Validates: Requirements 2.1, 2.4**

**Property 6: Store initialization completeness**
*For any* newly created store, the store should have a default theme and at least one sample product
**Validates: Requirements 2.2**

**Property 7: Store ownership assignment**
*For any* store creation, the creating user should be associated as Store Owner with correct permissions
**Validates: Requirements 2.5**

### Multi-Tenancy Properties

**Property 8: Subdomain extraction**
*For any* API request with a subdomain, the middleware should correctly extract and attach storeId to request context
**Validates: Requirements 3.1**

**Property 9: Tenant data isolation**
*For any* Store Owner querying products, the results should contain only products where storeId matches their store
**Validates: Requirements 3.2, 3.3**

**Property 10: Super admin cross-tenant access**
*For any* Super Admin query, results should include data from all stores without tenant filtering
**Validates: Requirements 3.4**

**Property 11: Automatic tenant filtering**
*For any* database query on tenant-scoped resources, the query should automatically include storeId filter
**Validates: Requirements 3.5**

### Product Management Properties

**Property 12: Product data persistence**
*For any* valid product creation request, all specified fields (title, description, price, SKU, category, status) should be stored
**Validates: Requirements 4.1**

**Property 13: Variant inventory creation**
*For any* product with N variant options, the system should create exactly N variant records with separate inventory
**Validates: Requirements 4.2**

**Property 14: Draft product visibility**
*For any* product with status DRAFT, the product should not appear in storefront queries
**Validates: Requirements 4.4**

**Property 15: Product-collection bidirectional relationship**
*For any* product assigned to a collection, the product should be queryable from the collection and vice versa
**Validates: Requirements 4.5**


### Inventory Management Properties

**Property 16: Inventory deduction on order**
*For any* order placement, inventory for each ordered variant should decrease by the ordered quantity
**Validates: Requirements 5.1**

**Property 17: Inventory audit trail**
*For any* inventory quantity update, an inventory log entry should be created with timestamp and reason
**Validates: Requirements 5.3**

**Property 18: Order cancellation inventory restoration**
*For any* order, placing then cancelling the order should restore inventory to original levels
**Validates: Requirements 5.4**

### Order Lifecycle Properties

**Property 19: Order creation with pending status**
*For any* valid checkout completion, an order should be created with status PENDING
**Validates: Requirements 6.1**

**Property 20: Payment confirmation status transition**
*For any* order with PENDING status, payment confirmation should update status to PAID
**Validates: Requirements 6.2**

**Property 21: Shipping status transition**
*For any* order with PAID status, marking as shipped should update status to SHIPPED
**Validates: Requirements 6.3**

**Property 22: Order cancellation with refund**
*For any* paid order, cancellation should restore inventory and create a refund record
**Validates: Requirements 6.4**

**Property 23: Return refund creation**
*For any* return request, a refund record should be created with PENDING status
**Validates: Requirements 6.5**

### Customer Management Properties

**Property 24: Customer store association**
*For any* customer account creation, the customer should be associated with the correct storeId
**Validates: Requirements 7.1**

**Property 25: Customer order history completeness**
*For any* customer, all orders placed by that customer should be retrievable through their profile
**Validates: Requirements 7.2**

**Property 26: Customer tag persistence**
*For any* tag added to a customer, the tag should be stored and queryable
**Validates: Requirements 7.3**

**Property 27: Customer note metadata**
*For any* note added to a customer, the note should include timestamp and author information
**Validates: Requirements 7.4**

**Property 28: Customer tenant isolation**
*For any* Store Owner querying customers, results should contain only customers belonging to their storeId
**Validates: Requirements 7.5**

### Cart and Checkout Properties

**Property 29: Cart state synchronization**
*For any* authenticated customer adding items to cart, cart items should exist in both browser state and database
**Validates: Requirements 8.1**

**Property 30: Checkout inventory validation**
*For any* checkout attempt, if any cart item has insufficient inventory, checkout should fail with specific error
**Validates: Requirements 8.2**

**Property 31: Payment completion order creation**
*For any* successful payment, an order should be created and the cart should be cleared
**Validates: Requirements 8.4**

**Property 32: Checkout validation cart preservation**
*For any* checkout validation failure, the cart should remain unchanged
**Validates: Requirements 8.5**


### Discount Management Properties

**Property 33: Discount code validation and application**
*For any* valid discount code applied at checkout, the order total should be reduced by the discount amount
**Validates: Requirements 9.2**

**Property 34: Discount usage limit enforcement**
*For any* discount with usage limit N, after N uses the discount should be rejected
**Validates: Requirements 9.3**

**Property 35: Discount expiration enforcement**
*For any* discount with expiration date, applying the discount after expiration should fail
**Validates: Requirements 9.4**

**Property 36: Auto-apply discount application**
*For any* order meeting auto-apply discount criteria, the discount should be applied without code entry
**Validates: Requirements 9.5**

### Analytics Properties

**Property 37: Analytics tenant scoping**
*For any* Store Owner accessing analytics, all metrics should be calculated only from their storeId data
**Validates: Requirements 10.2**

**Property 38: Trending products ranking**
*For any* date range, trending products should be ranked by sales volume in descending order
**Validates: Requirements 10.3**

**Property 39: Revenue time-series aggregation**
*For any* date range, revenue data should be aggregatable by day, week, or month
**Validates: Requirements 10.4**

**Property 40: Analytics event persistence**
*For any* analytics event, the event should be stored in MongoDB with storeId, event type, and timestamp
**Validates: Requirements 10.5**

### Theme Customization Properties

**Property 41: Theme application immediacy**
*For any* theme selection, the storefront should reflect the new theme on next page load
**Validates: Requirements 11.1**

**Property 42: Theme color persistence**
*For any* theme color change, the new colors should be persisted and applied to storefront
**Validates: Requirements 11.3**

**Property 43: Custom CSS injection**
*For any* custom CSS input, the CSS should be included in all storefront pages
**Validates: Requirements 11.4**

### Super Admin Properties

**Property 44: Admin panel store visibility**
*For any* Super Admin accessing admin panel, all stores should be visible regardless of status
**Validates: Requirements 12.1**

**Property 45: Store suspension access blocking**
*For any* store marked as SUSPENDED, storefront and dashboard access should be denied for that store's users
**Validates: Requirements 12.2**

**Property 46: Platform-wide analytics aggregation**
*For any* Super Admin viewing platform analytics, metrics should aggregate data across all stores
**Validates: Requirements 12.3**

**Property 47: Store search matching**
*For any* search query, results should include stores matching name, owner email, or subdomain
**Validates: Requirements 12.4**

**Property 48: Custom domain enablement**
*For any* domain approval, the custom domain should be associated with the store and accessible
**Validates: Requirements 12.5**


### Subscription Management Properties

**Property 49: Subscription tier product limits**
*For any* store on a subscription tier with product limit N, creating product N+1 should fail
**Validates: Requirements 13.2**

**Property 50: Subscription upgrade immediate effect**
*For any* subscription upgrade, feature limits should be updated immediately without delay
**Validates: Requirements 13.4**

**Property 51: Free tier feature restrictions**
*For any* store on FREE tier, access to advanced analytics and theme customization should be denied
**Validates: Requirements 13.5**

### Payment Processing Properties

**Property 52: Webhook signature verification**
*For any* payment webhook received, the signature should be verified before processing
**Validates: Requirements 14.2**

**Property 53: COD payment bypass**
*For any* order with COD payment method, payment processing should be skipped and status set to PENDING
**Validates: Requirements 14.3**

**Property 54: Payment failure error handling**
*For any* payment processing failure, an error log should be created and user-friendly message displayed
**Validates: Requirements 14.5**

### AI Features Properties

**Property 55: AI content caching**
*For any* AI-generated content, the result should be cached in MongoDB with appropriate cache key
**Validates: Requirements 15.4**

### Activity Logging Properties

**Property 56: Action logging completeness**
*For any* Store Owner action, an activity log entry should be created with userId, storeId, action, and timestamp
**Validates: Requirements 16.1**

**Property 57: Error logging with context**
*For any* error occurrence, an error log should be created with stack trace and request context
**Validates: Requirements 16.2**

**Property 58: Analytics event storage**
*For any* analytics event tracked, the event should be stored in MongoDB with event type and metadata
**Validates: Requirements 16.3**

**Property 59: Log filtering capability**
*For any* log query with filters, results should match all specified filter criteria (store, user, action type, date range)
**Validates: Requirements 16.4**

**Property 60: Admin audit trail**
*For any* sensitive admin operation, an admin audit log entry should be created
**Validates: Requirements 16.5**

### Search and Filtering Properties

**Property 61: Product search matching**
*For any* search query, results should include products where title, description, or category contains the query
**Validates: Requirements 18.1**

**Property 62: Price range filtering**
*For any* price range filter, results should include only products with price within the specified range
**Validates: Requirements 18.2**

**Property 63: Category filtering**
*For any* category filter, results should include only products assigned to that category
**Validates: Requirements 18.3**

**Property 64: Availability filtering**
*For any* availability filter set to "in stock", results should include only products with at least one variant having inventory > 0
**Validates: Requirements 18.4**

**Property 65: Search tenant scoping**
*For any* search query, results should include only products from the current store's storeId
**Validates: Requirements 18.5**


### Wishlist Management Properties

**Property 66: Wishlist item persistence**
*For any* product added to wishlist, the wishlist item should be stored and associated with the customer
**Validates: Requirements 19.1**

**Property 67: Wishlist retrieval completeness**
*For any* customer, viewing wishlist should return all saved products with current prices and availability
**Validates: Requirements 19.2**

**Property 68: Wishlist item removal**
*For any* wishlist item removal, the item should be deleted from the database
**Validates: Requirements 19.3**

**Property 69: Wishlist to cart transfer**
*For any* wishlist item moved to cart, the item should appear in the shopping cart
**Validates: Requirements 19.4**

**Property 70: Product deletion wishlist cleanup**
*For any* product deletion, the product should be removed from all customer wishlists
**Validates: Requirements 19.5**

### API Response Properties

**Property 71: Response format consistency**
*For any* successful API response, the response should follow consistent JSON structure with data, status, and message fields
**Validates: Requirements 20.1**

**Property 72: Error response completeness**
*For any* API error, the response should include status code, error message, and error code
**Validates: Requirements 20.2**

**Property 73: Timestamp format standardization**
*For any* API response containing timestamps, all timestamps should be in ISO 8601 format
**Validates: Requirements 20.3**

**Property 74: Pagination metadata completeness**
*For any* paginated API response, the response should include page, limit, total, and hasNext fields
**Validates: Requirements 20.5**

## Error Handling

### Error Categories

**1. Validation Errors (400)**
- Invalid input data
- Missing required fields
- Format violations
- Business rule violations

**2. Authentication Errors (401)**
- Invalid or expired JWT
- Missing authentication token
- Invalid credentials

**3. Authorization Errors (403)**
- Insufficient permissions
- Tenant isolation violations
- Subscription tier restrictions

**4. Not Found Errors (404)**
- Resource does not exist
- Invalid resource ID

**5. Conflict Errors (409)**
- Duplicate subdomain
- Duplicate SKU
- Concurrent modification conflicts

**6. Business Logic Errors (422)**
- Insufficient inventory
- Expired discount code
- Subscription limit exceeded

**7. External Service Errors (502/503)**
- Payment gateway failures
- Email service failures
- Storage service failures
- AI API failures

**8. Internal Server Errors (500)**
- Unexpected exceptions
- Database connection failures


### Error Response Format

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;           // Machine-readable error code
    message: string;        // User-friendly message
    details?: any;          // Additional error context
    field?: string;         // Field name for validation errors
    timestamp: string;      // ISO 8601 timestamp
    requestId: string;      // For error tracking
  };
}
```

### Error Handling Strategy

**1. Validation Layer**
- Use Zod schemas for request validation
- Return detailed field-level errors
- Validate before business logic execution

**2. Service Layer**
- Throw custom error classes
- Include error codes and context
- Log errors with full context

**3. Controller Layer**
- Catch and transform errors
- Map to appropriate HTTP status codes
- Return consistent error responses

**4. Global Error Handler**
- Catch unhandled exceptions
- Log to MongoDB error collection
- Return generic 500 errors for unexpected failures
- Never expose internal details in production

**5. External Service Failures**
- Implement retry logic with exponential backoff
- Provide fallback mechanisms where possible
- Log failures for monitoring
- Return user-friendly error messages

## Testing Strategy

### Dual Testing Approach

The platform uses both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit tests** verify specific examples, edge cases, and integration points
- **Property tests** verify universal properties that should hold across all inputs
- Together they provide complete coverage: unit tests catch concrete bugs, property tests verify general correctness

### Property-Based Testing

**Framework:** fast-check (for TypeScript/JavaScript)

**Configuration:**
- Minimum 100 iterations per property test
- Each property test must reference its design document property using format: `**Feature: ecommerce-saas-platform, Property {number}: {property_text}**`
- Each correctness property must be implemented by a SINGLE property-based test

**Key Property Tests:**

1. **Multi-tenancy isolation** - Generate random stores and verify data never leaks across tenants
2. **Inventory consistency** - Generate random order sequences and verify inventory always matches expected state
3. **Order lifecycle** - Generate random order state transitions and verify all transitions are valid
4. **Discount calculations** - Generate random discounts and orders, verify totals are always correct
5. **Authentication tokens** - Generate random token refresh sequences, verify tokens remain valid
6. **Search filtering** - Generate random products and filters, verify results always match criteria
7. **Subscription limits** - Generate random operations, verify limits are always enforced
8. **API response formats** - Generate random API calls, verify responses always follow schema

### Unit Testing

**Framework:** Jest + Supertest (for API testing)

**Coverage Areas:**

1. **Authentication flows**
   - Login with valid/invalid credentials
   - Token refresh
   - Password reset flow
   - Email verification

2. **Multi-tenancy middleware**
   - Subdomain extraction
   - Store resolution
   - Tenant context attachment

3. **Product management**
   - CRUD operations
   - Variant creation
   - Image upload
   - Status transitions

4. **Order processing**
   - Checkout validation
   - Payment processing
   - Status updates
   - Cancellation and refunds

5. **Payment integrations**
   - Stripe webhook handling
   - COD order creation
   - Payment failure handling

6. **Email notifications**
   - Order confirmation
   - Low stock alerts
   - Subscription notifications

7. **Analytics calculations**
   - Revenue aggregation
   - Trending products
   - Conversion rates

### Integration Testing

**Test Scenarios:**

1. **Complete order flow**
   - Customer adds products to cart
   - Proceeds through checkout
   - Completes payment
   - Receives confirmation
   - Store owner fulfills order

2. **Store onboarding**
   - User registers
   - Creates store
   - Customizes theme
   - Adds products
   - Receives first order

3. **Subscription lifecycle**
   - Store subscribes to plan
   - Reaches product limit
   - Upgrades subscription
   - Gains access to features

4. **Multi-tenant isolation**
   - Create multiple stores
   - Verify data isolation
   - Test cross-tenant access attempts

### Test Data Generation

**Strategies:**

1. **Factories** - Create test data builders for all models
2. **Seeders** - Populate test database with realistic data
3. **Generators** - Use fast-check generators for property tests
4. **Fixtures** - Maintain JSON fixtures for complex scenarios

### Continuous Testing

**CI/CD Pipeline:**

1. Run unit tests on every commit
2. Run property tests on every PR
3. Run integration tests before deployment
4. Monitor test coverage (target: 80%+)
5. Fail builds on test failures


## Business Logic Details

### Inventory Deduction Flow

```
1. Customer places order
2. Begin database transaction
3. For each order item:
   a. Lock variant row (SELECT FOR UPDATE)
   b. Check if inventory >= quantity
   c. If insufficient, rollback and return error
   d. Decrement inventory by quantity
   e. Create inventory log entry
4. Create order record
5. Commit transaction
6. Send order confirmation email (async)
```

### Refund Flow

```
1. Store owner initiates refund
2. Create refund record with PENDING status
3. If payment method is Stripe:
   a. Call Stripe refund API
   b. Wait for webhook confirmation
   c. Update refund status to COMPLETED
4. If payment method is COD:
   a. Mark refund as COMPLETED immediately
5. Restore inventory for all order items
6. Update order status to REFUNDED
7. Send refund confirmation email
```

### Order Lifecycle State Machine

```
PENDING → PAID → PROCESSING → SHIPPED → DELIVERED
   ↓        ↓         ↓
CANCELLED ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← ← 
   ↓
REFUNDED
```

**Valid Transitions:**
- PENDING → PAID (payment confirmed)
- PENDING → CANCELLED (customer cancels before payment)
- PAID → PROCESSING (store owner starts fulfillment)
- PAID → CANCELLED (store owner cancels)
- PROCESSING → SHIPPED (order dispatched)
- PROCESSING → CANCELLED (fulfillment issues)
- SHIPPED → DELIVERED (customer receives order)
- DELIVERED → REFUNDED (return processed)
- CANCELLED → REFUNDED (refund processed for paid order)

### Multi-Tenancy Middleware Logic

```typescript
async function tenantMiddleware(req, res, next) {
  // 1. Extract subdomain from hostname
  const hostname = req.hostname; // e.g., "shishir.myapp.com"
  const subdomain = hostname.split('.')[0];
  
  // 2. Skip for main domain or admin routes
  if (subdomain === 'www' || subdomain === 'admin' || req.path.startsWith('/api/v1/admin')) {
    return next();
  }
  
  // 3. Lookup store by subdomain
  const store = await prisma.store.findUnique({
    where: { subdomain },
    include: { subscription: true }
  });
  
  // 4. Handle store not found
  if (!store) {
    return res.status(404).json({
      success: false,
      error: { code: 'STORE_NOT_FOUND', message: 'Store not found' }
    });
  }
  
  // 5. Check store status
  if (store.status === 'SUSPENDED') {
    return res.status(403).json({
      success: false,
      error: { code: 'STORE_SUSPENDED', message: 'This store has been suspended' }
    });
  }
  
  // 6. Attach tenant context to request
  req.tenant = {
    storeId: store.id,
    subdomain: store.subdomain,
    store: store
  };
  
  next();
}
```

### Variant Management

**Variant Generation:**
When a product has multiple options (e.g., Size: [S, M, L], Color: [Red, Blue]):

```
Options: {size: [S, M, L], color: [Red, Blue]}

Generated Variants:
1. {size: S, color: Red} → SKU: PROD-001-S-RED
2. {size: S, color: Blue} → SKU: PROD-001-S-BLUE
3. {size: M, color: Red} → SKU: PROD-001-M-RED
4. {size: M, color: Blue} → SKU: PROD-001-M-BLUE
5. {size: L, color: Red} → SKU: PROD-001-L-RED
6. {size: L, color: Blue} → SKU: PROD-001-L-BLUE

Total variants: 3 × 2 = 6
```

**Variant Inventory:**
- Each variant has independent inventory count
- Inventory is tracked at variant level, not product level
- Product is "in stock" if ANY variant has inventory > 0
- Product is "out of stock" if ALL variants have inventory = 0

### Pricing Plan Restrictions

```typescript
const SUBSCRIPTION_LIMITS = {
  FREE: {
    maxProducts: 10,
    maxOrders: 50,
    maxStorage: 100 * 1024 * 1024, // 100MB
    features: {
      advancedAnalytics: false,
      customThemes: false,
      aiFeatures: false,
      customDomain: false,
      prioritySupport: false
    }
  },
  BASIC: {
    maxProducts: 100,
    maxOrders: 500,
    maxStorage: 1024 * 1024 * 1024, // 1GB
    features: {
      advancedAnalytics: true,
      customThemes: false,
      aiFeatures: true,
      customDomain: false,
      prioritySupport: false
    }
  },
  PRO: {
    maxProducts: -1, // unlimited
    maxOrders: -1, // unlimited
    maxStorage: 10 * 1024 * 1024 * 1024, // 10GB
    features: {
      advancedAnalytics: true,
      customThemes: true,
      aiFeatures: true,
      customDomain: true,
      prioritySupport: true
    }
  }
};
```

**Enforcement:**
- Check limits before creating resources
- Return 422 error if limit exceeded
- Suggest upgrade in error message
- Allow immediate access after upgrade


## API Endpoints

### Authentication Endpoints

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
POST   /api/v1/auth/verify-email
GET    /api/v1/auth/me
```

### Store Management Endpoints

```
POST   /api/v1/stores
GET    /api/v1/stores/:id
PATCH  /api/v1/stores/:id
DELETE /api/v1/stores/:id
GET    /api/v1/stores/:id/settings
PATCH  /api/v1/stores/:id/settings
```

### Product Endpoints

```
GET    /api/v1/products
POST   /api/v1/products
GET    /api/v1/products/:id
PATCH  /api/v1/products/:id
DELETE /api/v1/products/:id
POST   /api/v1/products/:id/variants
PATCH  /api/v1/products/:id/variants/:variantId
DELETE /api/v1/products/:id/variants/:variantId
POST   /api/v1/products/:id/images
DELETE /api/v1/products/:id/images/:imageId
```

### Order Endpoints

```
GET    /api/v1/orders
POST   /api/v1/orders
GET    /api/v1/orders/:id
PATCH  /api/v1/orders/:id
POST   /api/v1/orders/:id/cancel
POST   /api/v1/orders/:id/refund
POST   /api/v1/orders/:id/ship
POST   /api/v1/orders/:id/deliver
GET    /api/v1/orders/:id/invoice
```

### Customer Endpoints

```
GET    /api/v1/customers
POST   /api/v1/customers
GET    /api/v1/customers/:id
PATCH  /api/v1/customers/:id
DELETE /api/v1/customers/:id
GET    /api/v1/customers/:id/orders
POST   /api/v1/customers/:id/tags
DELETE /api/v1/customers/:id/tags/:tag
POST   /api/v1/customers/:id/notes
```

### Category & Collection Endpoints

```
GET    /api/v1/categories
POST   /api/v1/categories
GET    /api/v1/categories/:id
PATCH  /api/v1/categories/:id
DELETE /api/v1/categories/:id

GET    /api/v1/collections
POST   /api/v1/collections
GET    /api/v1/collections/:id
PATCH  /api/v1/collections/:id
DELETE /api/v1/collections/:id
POST   /api/v1/collections/:id/products
DELETE /api/v1/collections/:id/products/:productId
```

### Discount Endpoints

```
GET    /api/v1/discounts
POST   /api/v1/discounts
GET    /api/v1/discounts/:id
PATCH  /api/v1/discounts/:id
DELETE /api/v1/discounts/:id
POST   /api/v1/discounts/validate
```

### Analytics Endpoints

```
GET    /api/v1/analytics/overview
GET    /api/v1/analytics/sales
GET    /api/v1/analytics/orders
GET    /api/v1/analytics/products/trending
GET    /api/v1/analytics/customers
GET    /api/v1/analytics/revenue
POST   /api/v1/analytics/events
```

### Theme Endpoints

```
GET    /api/v1/themes
GET    /api/v1/themes/:id
POST   /api/v1/themes/:id/apply
GET    /api/v1/themes/settings
PATCH  /api/v1/themes/settings
POST   /api/v1/themes/settings/hero-image
PATCH  /api/v1/themes/settings/colors
PATCH  /api/v1/themes/settings/custom-css
```

### Payment Endpoints

```
POST   /api/v1/payments/stripe/create-intent
POST   /api/v1/payments/khalti/initiate
POST   /api/v1/payments/esewa/initiate
POST   /api/v1/payments/webhooks/stripe
POST   /api/v1/payments/webhooks/khalti
POST   /api/v1/payments/webhooks/esewa
```

### Subscription Endpoints

```
GET    /api/v1/subscriptions/plans
POST   /api/v1/subscriptions/subscribe
PATCH  /api/v1/subscriptions/upgrade
POST   /api/v1/subscriptions/cancel
GET    /api/v1/subscriptions/current
GET    /api/v1/subscriptions/invoices
```

### AI Endpoints

```
POST   /api/v1/ai/generate-description
POST   /api/v1/ai/generate-seo-title
POST   /api/v1/ai/suggest-category
POST   /api/v1/ai/enhance-image
POST   /api/v1/ai/chatbot/message
```

### Wishlist Endpoints

```
GET    /api/v1/wishlist
POST   /api/v1/wishlist
DELETE /api/v1/wishlist/:productId
POST   /api/v1/wishlist/:productId/move-to-cart
```

### Cart Endpoints (Storefront)

```
GET    /api/v1/cart
POST   /api/v1/cart/items
PATCH  /api/v1/cart/items/:itemId
DELETE /api/v1/cart/items/:itemId
DELETE /api/v1/cart
POST   /api/v1/cart/checkout
```

### Storefront Endpoints

```
GET    /api/v1/storefront/products
GET    /api/v1/storefront/products/:slug
GET    /api/v1/storefront/collections
GET    /api/v1/storefront/collections/:slug
GET    /api/v1/storefront/categories
GET    /api/v1/storefront/search
GET    /api/v1/storefront/theme
```

### Super Admin Endpoints

```
GET    /api/v1/admin/stores
GET    /api/v1/admin/stores/:id
PATCH  /api/v1/admin/stores/:id/suspend
PATCH  /api/v1/admin/stores/:id/activate
DELETE /api/v1/admin/stores/:id
GET    /api/v1/admin/analytics
GET    /api/v1/admin/users
GET    /api/v1/admin/subscriptions
POST   /api/v1/admin/stores/:id/approve-domain
GET    /api/v1/admin/logs
```

## Deployment Architecture

### Infrastructure Components

```
┌─────────────────────────────────────────────────────────┐
│                    Load Balancer                         │
│                  (Nginx / Cloudflare)                    │
└─────────────────────────────────────────────────────────┘
                            │
                ┌───────────┴───────────┐
                ▼                       ▼
    ┌──────────────────┐    ┌──────────────────┐
    │   Next.js App    │    │   Next.js App    │
    │   (Frontend)     │    │   (Frontend)     │
    └──────────────────┘    └──────────────────┘
                │                       │
                └───────────┬───────────┘
                            ▼
                ┌──────────────────┐
                │  Express.js API  │
                │   (Backend)      │
                └──────────────────┘
                            │
                ┌───────────┴───────────┐
                ▼                       ▼
    ┌──────────────────┐    ┌──────────────────┐
    │   PostgreSQL     │    │     MongoDB      │
    │   (Primary DB)   │    │   (Logs/Cache)   │
    └──────────────────┘    └──────────────────┘
```

### Docker Configuration

**docker-compose.yml:**

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: ecommerce_saas
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  mongodb:
    image: mongo:6
    environment:
      MONGO_INITDB_ROOT_USERNAME: ${MONGO_USER}
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
    volumes:
      - mongo_data:/data/db
    ports:
      - "27017:27017"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  backend:
    build: ./backend
    environment:
      DATABASE_URL: ${DATABASE_URL}
      MONGODB_URI: ${MONGODB_URI}
      REDIS_URL: ${REDIS_URL}
      JWT_SECRET: ${JWT_SECRET}
      STRIPE_SECRET_KEY: ${STRIPE_SECRET_KEY}
    ports:
      - "4000:4000"
    depends_on:
      - postgres
      - mongodb
      - redis

  frontend:
    build: ./frontend
    environment:
      NEXT_PUBLIC_API_URL: ${API_URL}
    ports:
      - "3000:3000"
    depends_on:
      - backend

  nginx:
    image: nginx:alpine
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - frontend
      - backend

volumes:
  postgres_data:
  mongo_data:
  redis_data:
```


### Nginx Configuration for Subdomains

```nginx
# nginx.conf

http {
  upstream frontend {
    server frontend:3000;
  }

  upstream backend {
    server backend:4000;
  }

  # Main domain - redirect to www
  server {
    listen 80;
    server_name myapp.com;
    return 301 https://www.myapp.com$request_uri;
  }

  # WWW domain - marketing site
  server {
    listen 80;
    server_name www.myapp.com;
    
    location / {
      proxy_pass http://frontend;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
    }
  }

  # Admin subdomain
  server {
    listen 80;
    server_name admin.myapp.com;
    
    location / {
      proxy_pass http://frontend;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /api {
      proxy_pass http://backend;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
    }
  }

  # Store subdomains - wildcard
  server {
    listen 80;
    server_name *.myapp.com;
    
    # Exclude www and admin
    if ($host ~* ^(www|admin)\.myapp\.com$) {
      return 404;
    }
    
    location / {
      proxy_pass http://frontend;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
    
    location /api {
      proxy_pass http://backend;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
  }
}
```

### Environment Variables

**Backend (.env):**

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce_saas"
MONGODB_URI="mongodb://user:password@localhost:27017/ecommerce_logs"
REDIS_URL="redis://localhost:6379"

# JWT
JWT_SECRET="your-super-secret-jwt-key"
JWT_REFRESH_SECRET="your-refresh-token-secret"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Stripe
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."

# Khalti
KHALTI_SECRET_KEY="..."
KHALTI_PUBLIC_KEY="..."

# eSewa
ESEWA_MERCHANT_ID="..."
ESEWA_SECRET_KEY="..."

# Storage
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."

# Email
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="..."
SMTP_PASSWORD="..."
EMAIL_FROM="noreply@myapp.com"

# AI
OPENAI_API_KEY="sk-..."

# App
NODE_ENV="development"
PORT="4000"
FRONTEND_URL="http://localhost:3000"
BACKEND_URL="http://localhost:4000"
```

**Frontend (.env.local):**

```bash
NEXT_PUBLIC_API_URL="http://localhost:4000/api/v1"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
NEXT_PUBLIC_KHALTI_PUBLIC_KEY="..."
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### CI/CD Pipeline

**GitHub Actions Workflow:**

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      
      mongodb:
        image: mongo:6
        options: >-
          --health-cmd "mongosh --eval 'db.runCommand({ ping: 1 })'"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install backend dependencies
        working-directory: ./backend
        run: npm ci
      
      - name: Run Prisma migrations
        working-directory: ./backend
        run: npx prisma migrate deploy
      
      - name: Run unit tests
        working-directory: ./backend
        run: npm test
      
      - name: Run property tests
        working-directory: ./backend
        run: npm run test:property
      
      - name: Install frontend dependencies
        working-directory: ./frontend
        run: npm ci
      
      - name: Build frontend
        working-directory: ./frontend
        run: npm run build
      
      - name: Run frontend tests
        working-directory: ./frontend
        run: npm test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Deploy to production
        run: |
          # Add deployment commands here
          # e.g., deploy to AWS, Vercel, etc.
```

## Security Considerations

### Authentication Security

1. **Password Hashing:** Use bcrypt with salt rounds >= 12
2. **JWT Security:** 
   - Short-lived access tokens (15 minutes)
   - Long-lived refresh tokens (7 days)
   - Store refresh tokens in httpOnly cookies
   - Implement token rotation
3. **Rate Limiting:** Limit login attempts (5 per 15 minutes)
4. **Email Verification:** Require email verification before full access

### Multi-Tenancy Security

1. **Tenant Isolation:** Always filter by storeId in queries
2. **Authorization Checks:** Verify user belongs to store before operations
3. **Super Admin Bypass:** Only allow for explicitly authorized routes
4. **Subdomain Validation:** Prevent subdomain hijacking

### API Security

1. **CORS:** Configure allowed origins
2. **Rate Limiting:** Implement per-IP and per-user rate limits
3. **Input Validation:** Validate all inputs with Zod schemas
4. **SQL Injection:** Use Prisma parameterized queries
5. **XSS Prevention:** Sanitize user-generated content
6. **CSRF Protection:** Use CSRF tokens for state-changing operations

### Payment Security

1. **PCI Compliance:** Never store card details
2. **Webhook Verification:** Always verify webhook signatures
3. **HTTPS Only:** Enforce HTTPS for all payment operations
4. **Idempotency:** Use idempotency keys for payment operations

### Data Security

1. **Encryption at Rest:** Encrypt sensitive data in database
2. **Encryption in Transit:** Use TLS 1.3
3. **Backup Strategy:** Daily automated backups with 30-day retention
4. **Access Logs:** Log all data access for audit trail

## Performance Optimization

### Database Optimization

1. **Indexing Strategy:**
   - Index all foreign keys
   - Index frequently queried fields (storeId, status, createdAt)
   - Composite indexes for common query patterns
   - Full-text search indexes for product search

2. **Query Optimization:**
   - Use select to fetch only needed fields
   - Implement pagination for large result sets
   - Use database-level aggregations
   - Implement query result caching

3. **Connection Pooling:**
   - Configure Prisma connection pool
   - Set appropriate pool size based on load

### Caching Strategy

1. **Redis Caching:**
   - Cache frequently accessed data (store settings, themes)
   - Cache computed analytics (TTL: 5 minutes)
   - Cache product listings (invalidate on update)
   - Session storage

2. **CDN Caching:**
   - Cache static assets (images, CSS, JS)
   - Cache storefront pages (with stale-while-revalidate)
   - Edge caching for global performance

### Frontend Optimization

1. **Code Splitting:** Dynamic imports for routes
2. **Image Optimization:** Next.js Image component with lazy loading
3. **Bundle Size:** Tree shaking and minification
4. **SSR/SSG:** Use appropriate rendering strategy per page
5. **Prefetching:** Prefetch critical resources

### API Optimization

1. **Response Compression:** Gzip/Brotli compression
2. **Batch Endpoints:** Allow batching related requests
3. **GraphQL (Optional):** Consider for complex data fetching
4. **Pagination:** Cursor-based pagination for large datasets

## Monitoring and Observability

### Logging

1. **Application Logs:** Winston/Pino for structured logging
2. **Access Logs:** Nginx access logs
3. **Error Logs:** MongoDB error collection
4. **Audit Logs:** Track all sensitive operations

### Metrics

1. **Application Metrics:**
   - Request rate and latency
   - Error rates
   - Database query performance
   - Cache hit rates

2. **Business Metrics:**
   - Active stores
   - Total orders
   - Revenue
   - Conversion rates

### Alerting

1. **Error Alerts:** Notify on error rate spikes
2. **Performance Alerts:** Notify on slow queries
3. **Business Alerts:** Notify on payment failures
4. **Infrastructure Alerts:** Notify on resource exhaustion

### Tools

1. **APM:** New Relic / Datadog
2. **Error Tracking:** Sentry
3. **Uptime Monitoring:** Pingdom / UptimeRobot
4. **Log Aggregation:** ELK Stack / CloudWatch

## Scalability Considerations

### Horizontal Scaling

1. **Stateless Backend:** Enable multiple backend instances
2. **Load Balancing:** Distribute traffic across instances
3. **Session Storage:** Use Redis for shared sessions
4. **Database Read Replicas:** Scale read operations

### Vertical Scaling

1. **Database:** Increase resources as needed
2. **Cache:** Increase Redis memory
3. **Compute:** Scale instance sizes

### Database Sharding (Future)

1. **Shard by storeId:** Each shard contains subset of stores
2. **Routing Layer:** Route queries to appropriate shard
3. **Cross-shard Queries:** Handle super admin queries

This design provides a comprehensive foundation for building a production-ready, scalable eCommerce SaaS platform with proper multi-tenancy, security, and performance considerations.
