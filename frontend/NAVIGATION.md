# Dashboard Navigation Overview

This document provides an overview of all navigation links and pages in the dashboard.

## Navigation Structure

All dashboard pages are accessible through:
1. **Desktop Sidebar** - Fixed left sidebar on large screens
2. **Mobile Sidebar** - Slide-out menu on mobile devices
3. **Quick Actions** - Dashboard home page shortcuts
4. **Breadcrumb Links** - Contextual navigation within pages

## Main Navigation Links

### 1. Dashboard (`/dashboard`)
**Status:** ✅ Implemented  
**Description:** Main dashboard home page with key metrics and recent orders  
**Features:**
- Sales overview cards (Total Sales, Orders, AOV, Conversion Rate)
- Quick action buttons
- Recent orders table
- Analytics integration

### 2. Products (`/dashboard/products`)
**Status:** ✅ Fully Implemented  
**Description:** Complete product management system  
**Features:**
- Product list with table/grid view
- Search and filters (status, category)
- Pagination
- Create new product (`/dashboard/products/new`)
- Edit product (`/dashboard/products/[id]/edit`)
- View product details (`/dashboard/products/[id]`)
- Delete products
- Image upload
- Variant management
- Category and collection assignment

**Sub-pages:**
- `/dashboard/products` - Product list
- `/dashboard/products/new` - Create new product
- `/dashboard/products/[id]` - Product detail view
- `/dashboard/products/[id]/edit` - Edit product

### 3. Orders (`/dashboard/orders`)
**Status:** 🚧 Placeholder  
**Description:** Order management and fulfillment  
**Planned Features:**
- Order list with filters
- Order details
- Status updates
- Fulfillment tracking
- Refund processing

### 4. Customers (`/dashboard/customers`)
**Status:** 🚧 Placeholder  
**Description:** Customer relationship management  
**Planned Features:**
- Customer list
- Customer profiles
- Order history
- Tags and notes
- Customer segmentation

### 5. Categories (`/dashboard/categories`)
**Status:** 🚧 Placeholder  
**Description:** Product category organization  
**Planned Features:**
- Category hierarchy
- Product assignment
- Category filters
- Nested categories

### 6. Collections (`/dashboard/collections`)
**Status:** 🚧 Placeholder  
**Description:** Curated product collections  
**Planned Features:**
- Collection creation
- Product assignment
- Featured collections
- Collection ordering

### 7. Discounts (`/dashboard/discounts`)
**Status:** 🚧 Placeholder  
**Description:** Discount code management  
**Planned Features:**
- Discount code creation
- Percentage/fixed discounts
- Usage limits
- Expiration dates
- Auto-apply discounts

### 8. Analytics (`/dashboard/analytics`)
**Status:** 🚧 Placeholder  
**Description:** Store performance analytics  
**Planned Features:**
- Sales reports
- Revenue charts
- Trending products
- Conversion rates
- Customer insights

### 9. Themes (`/dashboard/themes`)
**Status:** 🚧 Placeholder  
**Description:** Storefront theme customization  
**Planned Features:**
- Theme selection
- Color customization
- Hero image upload
- Custom CSS editor
- Theme preview

### 10. Settings (`/dashboard/settings`)
**Status:** 🚧 Placeholder  
**Description:** Store settings and configuration  
**Planned Features:**
- Store information
- Payment methods
- Shipping settings
- Email notifications
- Domain settings

### 11. Admin (`/dashboard/admin`)
**Status:** ⚠️ Partial (Super Admin only)  
**Description:** Platform administration (Super Admin access)  
**Planned Features:**
- Store management
- User management
- Platform analytics
- System logs

## Quick Actions (Dashboard Home)

The dashboard home page includes quick action buttons for common tasks:
- **Add Product** → `/dashboard/products/new`
- **View Orders** → `/dashboard/orders`
- **Manage Customers** → `/dashboard/customers`
- **View Storefront** → `/` (storefront home)

## Navigation Components

### Sidebar Component
**Location:** `frontend/components/dashboard/Sidebar.tsx`  
**Features:**
- Fixed left sidebar on desktop
- Active link highlighting
- Icon + text navigation
- Logo and branding

### Mobile Sidebar Component
**Location:** `frontend/components/dashboard/MobileSidebar.tsx`  
**Features:**
- Slide-out menu for mobile
- Backdrop overlay
- Close button
- Same navigation items as desktop

### Topbar Component
**Location:** `frontend/components/dashboard/Topbar.tsx`  
**Features:**
- Mobile menu toggle
- User profile menu
- Notifications (planned)
- Search (planned)

## Layout Structure

All dashboard pages use the shared layout:
**Location:** `frontend/app/(dashboard)/layout.tsx`

**Structure:**
```
┌─────────────────────────────────────┐
│           Topbar                     │
├──────────┬──────────────────────────┤
│          │                          │
│ Sidebar  │   Page Content          │
│          │                          │
│          │                          │
└──────────┴──────────────────────────┘
```

## Authentication

All dashboard pages are protected by the `AuthGuard` component, which:
- Checks for valid authentication
- Redirects to login if not authenticated
- Verifies user role/permissions
- Handles token refresh

## Responsive Design

- **Desktop (lg+):** Fixed sidebar + main content
- **Tablet (md):** Collapsible sidebar
- **Mobile (sm):** Hamburger menu with slide-out sidebar

## Future Enhancements

1. **Breadcrumb Navigation** - Add breadcrumbs for nested pages
2. **Search** - Global search in topbar
3. **Notifications** - Real-time notification center
4. **Keyboard Shortcuts** - Quick navigation with keyboard
5. **Recent Pages** - Track and quick-access recent pages
6. **Favorites** - Pin frequently used pages

## Development Status Legend

- ✅ **Fully Implemented** - Complete with all features
- 🚧 **Placeholder** - Page exists but needs implementation
- ⚠️ **Partial** - Some features implemented
- ❌ **Not Started** - Not yet created

## Related Files

- Navigation components: `frontend/components/dashboard/`
- Dashboard pages: `frontend/app/(dashboard)/`
- API client: `frontend/lib/api.ts`
- Hooks: `frontend/hooks/`
- Types: `frontend/types/index.ts`
