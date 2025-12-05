# eCommerce SaaS Platform - Frontend

This is the frontend application for the multi-tenant eCommerce SaaS platform, built with Next.js 15, TypeScript, and Tailwind CSS.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **UI Library**: React 18
- **Language**: TypeScript
- **Styling**: Tailwind CSS + ShadCN UI
- **State Management**: Zustand
- **Form Validation**: React Hook Form + Zod
- **HTTP Client**: Axios
- **Icons**: Lucide React

## Project Structure

```
frontend/
├── app/                    # Next.js App Router pages
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Home page
│   └── globals.css        # Global styles with ShadCN variables
├── components/
│   └── ui/                # ShadCN UI components
│       ├── button.tsx
│       ├── input.tsx
│       ├── card.tsx
│       └── label.tsx
├── hooks/                 # Custom React hooks
│   ├── useAuth.ts        # Authentication hook
│   ├── useCart.ts        # Shopping cart hook
│   ├── useProducts.ts    # Products management hook
│   ├── useOrders.ts      # Orders management hook
│   └── useAnalytics.ts   # Analytics hook
├── stores/               # Zustand state stores
│   ├── authStore.ts     # Authentication state
│   ├── cartStore.ts     # Shopping cart state
│   └── themeStore.ts    # Theme customization state
├── lib/
│   ├── api.ts           # Axios API client with interceptors
│   └── utils.ts         # Utility functions (cn helper)
├── types/
│   └── index.ts         # TypeScript type definitions
└── components.json      # ShadCN UI configuration

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your API URL
```

### Development

```bash
# Run development server
npm run dev

# Open http://localhost:3000
```

### Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

## Features Implemented

### 1. Next.js 15 Setup
- ✅ App Router configuration
- ✅ TypeScript configuration with path aliases
- ✅ Tailwind CSS with ShadCN UI theme
- ✅ Global styles and CSS variables

### 2. ShadCN UI Components
- ✅ Button component
- ✅ Input component
- ✅ Card component
- ✅ Label component
- ✅ Utility function for className merging

### 3. Zustand State Management
- ✅ **authStore**: User authentication state (user, tokens, login/logout)
- ✅ **cartStore**: Shopping cart state (items, add/remove/update, totals)
- ✅ **themeStore**: Theme customization state (theme, settings, colors)
- ✅ Persistent storage with localStorage

### 4. API Client
- ✅ Axios instance with base configuration
- ✅ Request interceptor for JWT token injection
- ✅ Response interceptor for error handling and token refresh
- ✅ Comprehensive API endpoint functions for all backend routes:
  - Authentication (login, register, logout, password reset)
  - Products (CRUD, variants, images)
  - Orders (CRUD, cancel, refund, ship, deliver)
  - Customers (CRUD, tags, notes, order history)
  - Cart (add, update, remove, checkout)
  - Discounts (CRUD, validate)
  - Analytics (overview, sales, trending products, revenue)
  - Themes (get, apply, customize)
  - Wishlist (add, remove, move to cart)
  - Storefront (products, collections, categories, search)
  - Stores (create, update, settings)
  - Subscriptions (plans, subscribe, upgrade, cancel)
  - Payments (Stripe, Khalti, eSewa)
  - Categories & Collections (CRUD)
  - AI (generate descriptions, SEO titles, chatbot)
  - Admin (stores, analytics, users, logs)

### 5. Custom Hooks
- ✅ **useAuth**: Authentication operations (login, register, logout, password reset)
- ✅ **useCart**: Cart management (add, remove, update, checkout, sync)
- ✅ **useProducts**: Product operations (fetch, create, update, delete, upload images)
- ✅ **useOrders**: Order management (fetch, create, update, cancel, refund, ship, deliver)
- ✅ **useAnalytics**: Analytics data (overview, sales, trending products, revenue, event tracking)

### 6. TypeScript Types
- ✅ Complete type definitions for all entities:
  - User, Store, Product, Order, Customer
  - Cart, Discount, Theme, Analytics
  - Wishlist, Subscription, Payment
  - API responses and pagination

## Environment Variables

Create a `.env.local` file with:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
NEXT_PUBLIC_KHALTI_PUBLIC_KEY=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## API Client Usage

```typescript
import { productsApi, authApi } from "@/lib/api";

// Login
const response = await authApi.login({ email, password });
const { user, tokens } = response.data.data;

// Fetch products
const products = await productsApi.getAll({ page: 1, limit: 10 });
```

## Hooks Usage

```typescript
import { useAuth, useCart, useProducts } from "@/hooks";

function MyComponent() {
  const { user, login, logout } = useAuth();
  const { items, addItem, removeItem } = useCart();
  const { products, loading, fetchProducts } = useProducts();
  
  // Use the hooks...
}
```

## State Management Usage

```typescript
import { useAuthStore, useCartStore } from "@/stores";

function MyComponent() {
  const user = useAuthStore((state) => state.user);
  const items = useCartStore((state) => state.items);
  
  // Access state...
}
```

## Next Steps

The following features need to be implemented:

1. **Authentication UI** (Task 30)
   - Login/Register pages
   - Password reset flow
   - Auth guards

2. **Dashboard Layout** (Task 31)
   - Sidebar navigation
   - Topbar with user menu
   - Dashboard home page

3. **Product Management UI** (Task 32)
   - Product list page
   - Product form
   - Image upload

4. **Order Management UI** (Task 33)
   - Order list page
   - Order detail page

5. **Additional Features**
   - Customer management UI
   - Analytics dashboard
   - Storefront pages
   - Theme customization UI
   - And more...

## Code Quality

- ✅ TypeScript strict mode enabled
- ✅ ESLint configured
- ✅ Prettier configured
- ✅ No TypeScript errors
- ✅ Consistent code style

## Notes

- All API calls include automatic JWT token injection
- Token refresh is handled automatically on 401 errors
- Cart state syncs with backend for authenticated users
- All stores persist to localStorage
- Error handling is built into all hooks
