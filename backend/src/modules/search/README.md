# Search Module

This module implements the search and filtering functionality for the eCommerce platform storefront.

## Features

- **Text Search**: Search products by title, description, or category name
- **Price Range Filtering**: Filter products by minimum and maximum price
- **Category Filtering**: Filter products by category
- **Availability Filtering**: Filter to show only in-stock products
- **Tenant Scoping**: All searches are automatically scoped to the current store
- **Pagination**: Support for paginated results

## API Endpoints

### Search Products

```
GET /api/v1/storefront/search
```

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| q or query | string | No | Search query for title, description, or category |
| categoryId | string | No | Filter by category ID |
| minPrice | number | No | Minimum price filter |
| maxPrice | number | No | Maximum price filter |
| inStock | boolean | No | Filter to show only in-stock products (true/false or 1/0) |
| page | number | No | Page number (default: 1) |
| limit | number | No | Results per page (default: 20, max: 100) |

**Example Request:**

```bash
GET /api/v1/storefront/search?q=shirt&minPrice=10&maxPrice=50&inStock=true&page=1&limit=20
```

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "prod_123",
      "title": "Blue Cotton Shirt",
      "description": "Comfortable cotton shirt",
      "slug": "blue-cotton-shirt",
      "status": "ACTIVE",
      "variants": [
        {
          "id": "var_123",
          "title": "Small",
          "price": 29.99,
          "inventory": 10,
          "options": { "size": "S" }
        }
      ],
      "images": [
        {
          "id": "img_123",
          "url": "https://...",
          "altText": "Blue shirt"
        }
      ],
      "category": {
        "id": "cat_123",
        "name": "Shirts",
        "slug": "shirts"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### Get Categories

```
GET /api/v1/storefront/search/categories
```

Returns all categories for the current store to use in filtering.

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "cat_123",
      "name": "Shirts",
      "slug": "shirts",
      "description": "All types of shirts"
    }
  ]
}
```

### Get Price Range

```
GET /api/v1/storefront/search/price-range
```

Returns the minimum and maximum prices for products in the store.

**Response:**

```json
{
  "success": true,
  "data": {
    "minPrice": 9.99,
    "maxPrice": 199.99
  }
}
```

## Requirements Validation

This module implements the following requirements:

- **Requirement 18.1**: Product search by title, description, category
- **Requirement 18.2**: Price range filtering
- **Requirement 18.3**: Category filtering
- **Requirement 18.4**: Availability filtering
- **Requirement 18.5**: Tenant-scoped search results

## Implementation Details

### Tenant Scoping

All search queries automatically include the `storeId` filter to ensure data isolation between stores. The `storeId` is extracted from the request context by the tenant middleware.

### Active Products Only

The search only returns products with `status: ACTIVE` to ensure draft or archived products are not visible on the storefront.

### Price Filtering

Price filtering checks if ANY variant of a product falls within the specified price range. This means a product will be included if at least one of its variants matches the price criteria.

### Availability Filtering

When `inStock=true`, the search only returns products that have at least one variant with `inventory > 0`.

### Performance Considerations

- The search uses database indexes on `storeId`, `status`, and `categoryId` for optimal performance
- Text search uses case-insensitive matching
- Pagination limits are enforced (max 100 items per page)
- Only the first product image is returned in search results to reduce payload size

## Error Handling

The module returns appropriate error responses for:

- Missing store ID (400)
- Invalid pagination parameters (400)
- Invalid price range (400)
- Server errors (500)

All errors follow the standard error response format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```
