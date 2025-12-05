# Storefront Components

This directory contains the customer-facing storefront layout components for the eCommerce platform.

## Components

### Header

The main navigation header for the storefront.

**Features:**
- Responsive navigation menu
- Shopping cart icon with item count badge
- Search functionality
- User account access
- Wishlist access (for authenticated users)
- Mobile-friendly hamburger menu
- Theme-aware styling (uses colors from theme settings)

**Usage:**
```tsx
import { Header } from "@/components/storefront";

<Header />
```

### Footer

The footer component with links and contact information.

**Features:**
- Shop links (Products, Collections, Categories)
- Customer service links (Account, Orders, Help)
- Contact information (Address, Phone, Email)
- Social media links
- Legal links (Privacy, Terms, Shipping, Returns)
- Theme-aware styling

**Usage:**
```tsx
import { Footer } from "@/components/storefront";

<Footer />
```

### StorefrontLayout

A complete layout wrapper that includes Header and Footer with theme management.

**Features:**
- Automatically fetches and applies theme settings
- Injects custom CSS from theme settings
- Applies theme colors as CSS variables
- Provides consistent layout structure

**Usage:**
```tsx
import { StorefrontLayout } from "@/components/storefront";

export default function StorefrontPage() {
  return (
    <StorefrontLayout>
      <div>Your page content here</div>
    </StorefrontLayout>
  );
}
```

## Theme Integration

All components are theme-aware and will automatically apply:
- Primary color (for accents, buttons, badges)
- Secondary color (for text and headings)
- Custom CSS (injected into the page)

Theme settings are fetched from the API and stored in Zustand's theme store.

## Responsive Design

All components are fully responsive:
- **Mobile**: Hamburger menu, stacked layout
- **Tablet**: Partial navigation, optimized spacing
- **Desktop**: Full navigation, all features visible

## Requirements

Validates: Requirements 11.1 (Theme customization and storefront rendering)
