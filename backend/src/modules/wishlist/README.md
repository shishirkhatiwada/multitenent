# Wishlist Module

This module handles wishlist functionality for customers in the eCommerce platform.

## Features

- Add products to wishlist
- View wishlist with product details and availability
- Remove products from wishlist
- Move wishlist items to cart
- Automatic cleanup when products are deleted
- Check if product is in wishlist
- Get wishlist item count

## API Endpoints

### GET /api/v1/wishlist
Get customer's wishlist with product details, prices, and availability.

**Authentication:** Required  
**Response:** Array of wishlist items with enriched product data

### POST /api/v1/wishlist
Add a product to the customer's wishlist.

**Authentication:** Required  
**Body:**
```json
{
  "productId": "string"
}
```

### DELETE /api/v1/wishlist/:productId
Remove a product from the wishlist.

**Authentication:** Required  
**Params:** `productId` - ID of the product to remove

### POST /api/v1/wishlist/:productId/move-to-cart
Move a wishlist item to the shopping cart.

**Authentication:** Required  
**Params:** `productId` - ID of the product to move  
**Body (optional):**
```json
{
  "variantId": "string"  // Specific variant to add, otherwise first available variant is used
}
```

### GET /api/v1/wishlist/count
Get the total number of items in the customer's wishlist.

**Authentication:** Required  
**Response:**
```json
{
  "count": 5
}
```

### GET /api/v1/wishlist/check/:productId
Check if a specific product is in the customer's wishlist.

**Authentication:** Required  
**Params:** `productId` - ID of the product to check  
**Response:**
```json
{
  "isInWishlist": true
}
```

## Business Logic

### Add to Wishlist
- Validates customer exists and belongs to the store
- Validates product exists and belongs to the store
- Prevents duplicate entries
- Returns product with images and first variant

### Get Wishlist
- Returns all wishlist items for the customer
- Includes product details (images, variants, category)
- Enriches with availability information (in stock, lowest price)
- Sorted by creation date (newest first)

### Remove from Wishlist
- Validates customer and product ownership
- Removes the wishlist entry
- Returns success confirmation

### Move to Cart
- Validates customer and product
- Selects variant (specified or first available with inventory)
- Checks inventory availability
- Creates or updates cart item
- Removes from wishlist after successful cart addition
- Handles quantity updates if variant already in cart

### Product Deletion Cleanup
- Automatically removes deleted products from all customer wishlists
- Called when a product is deleted
- Returns count of affected wishlists

## Data Model

The wishlist uses the `Wishlist` model from Prisma:

```prisma
model Wishlist {
  id          String    @id @default(cuid())
  customerId  String
  customer    Customer  @relation(fields: [customerId], references: [id], onDelete: Cascade)
  productId   String
  product     Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  createdAt   DateTime  @default(now())
  
  @@unique([customerId, productId])
  @@index([customerId])
  @@index([productId])
}
```

## Requirements Validation

This module implements the following requirements:

- **19.1**: Add product to wishlist with customer association
- **19.2**: Retrieve wishlist with current prices and availability
- **19.3**: Remove product from wishlist
- **19.4**: Move wishlist item to cart
- **19.5**: Handle product deletion cleanup

## Error Handling

The module handles the following error cases:

- Customer not found (404)
- Product not found (404)
- Product already in wishlist (409)
- Product out of stock when moving to cart (422)
- Insufficient inventory (422)
- Store context missing (400)
- Authentication required (401)

## Multi-Tenancy

All wishlist operations are tenant-scoped:
- Customer must belong to the store
- Products must belong to the store
- Wishlist queries filter by store context
