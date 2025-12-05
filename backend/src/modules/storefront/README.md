# Storefront API Module

This module provides public-facing API endpoints for the storefront (customer-facing website). These endpoints do not require authentication and only return ACTIVE products.

## Features

- Public access (no authentication required)
- Tenant-aware (uses subdomain middleware)
- Only returns ACTIVE products
- Supports filtering, searching, and pagination
- Provides theme customization data

## Endpoints

### Products

#### GET /api/v1/storefront/products
List all ACTIVE products for the storefront.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)
- `categoryId` (optional): Filter by category UUID
- `collectionId` (optional): Filter by collection UUID
- `search` (optional): Search in title and description
- `minPrice` (optional): Minimum price filter
- `maxPrice` (optional): Maximum price filter
- `inStock` (optional): Filter by availability (true/false)

**Response:**
```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": {
    "products": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

#### GET /api/v1/storefront/products/:slug
Get a single ACTIVE product by slug.

**Response:**
```json
{
  "success": true,
  "message": "Product retrieved successfully",
  "data": {
    "id": "...",
    "title": "Product Name",
    "slug": "product-name",
    "description": "...",
    "status": "ACTIVE",
    "variants": [...],
    "images": [...],
    "category": {...},
    "collections": [...]
  }
}
```

### Collections

#### GET /api/v1/storefront/collections
List all collections with their ACTIVE products.

**Response:**
```json
{
  "success": true,
  "message": "Collections retrieved successfully",
  "data": [
    {
      "id": "...",
      "name": "Collection Name",
      "slug": "collection-name",
      "description": "...",
      "products": [...],
      "_count": {
        "products": 10
      }
    }
  ]
}
```

#### GET /api/v1/storefront/collections/:slug
Get a single collection by slug with its ACTIVE products.

**Response:**
```json
{
  "success": true,
  "message": "Collection retrieved successfully",
  "data": {
    "id": "...",
    "name": "Collection Name",
    "slug": "collection-name",
    "description": "...",
    "products": [
      {
        "product": {
          "id": "...",
          "title": "...",
          "variants": [...],
          "images": [...]
        }
      }
    ]
  }
}
```

### Categories

#### GET /api/v1/storefront/categories
List all categories with product counts (only ACTIVE products).

**Response:**
```json
{
  "success": true,
  "message": "Categories retrieved successfully",
  "data": [
    {
      "id": "...",
      "name": "Category Name",
      "slug": "category-name",
      "description": "...",
      "parent": {...},
      "children": [...],
      "_count": {
        "products": 15
      }
    }
  ]
}
```

### Theme

#### GET /api/v1/storefront/theme
Get theme settings for the storefront.

**Response:**
```json
{
  "success": true,
  "message": "Theme settings retrieved successfully",
  "data": {
    "theme": {
      "id": "...",
      "name": "Modern",
      "config": {...}
    },
    "heroImage": "https://...",
    "colors": {
      "primary": "#000000",
      "secondary": "#ffffff"
    },
    "customCSS": "...",
    "config": {...}
  }
}
```

## Implementation Details

### Multi-Tenancy
All endpoints use the `tenantMiddleware` to extract the store context from the subdomain. The storeId is automatically applied to all queries.

### Product Visibility
Only products with `status: ACTIVE` are returned. Draft, hidden, and archived products are excluded from storefront queries.

### No Authentication Required
Storefront endpoints are public and do not require authentication. This allows customers to browse products without logging in.

### Validation
Request validation is performed using Zod schemas to ensure data integrity.

## Requirements Validated

- **Requirement 4.4**: Draft products are hidden from storefront (only ACTIVE products returned)
- **Requirement 11.1**: Theme settings are accessible for storefront rendering

## Related Modules

- `products`: Product management (admin)
- `collections`: Collection management (admin)
- `categories`: Category management (admin)
- `themes`: Theme customization (admin)
- `search`: Product search functionality
