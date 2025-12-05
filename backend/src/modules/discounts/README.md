# Discount Management Module

This module handles discount code creation, validation, and application for the eCommerce platform.

## Features

- Create, read, update, and delete discount codes
- Support for multiple discount types:
  - **PERCENTAGE**: Percentage-based discount (e.g., 10% off)
  - **FIXED**: Fixed amount discount (e.g., $5 off)
  - **FREE_SHIPPING**: Free shipping discount
- Discount validation with:
  - Date range validation (start/end dates)
  - Usage limit enforcement
  - Minimum purchase requirements
- Auto-apply discounts for eligible orders
- Tenant-scoped discount management

## API Endpoints

### Public Endpoints

- `POST /api/v1/discounts/validate` - Validate a discount code during checkout

### Private Endpoints (Store Owner, Super Admin)

- `GET /api/v1/discounts` - Get all discounts for a store
- `POST /api/v1/discounts` - Create a new discount
- `GET /api/v1/discounts/:id` - Get a single discount
- `PATCH /api/v1/discounts/:id` - Update a discount
- `DELETE /api/v1/discounts/:id` - Delete a discount

## Usage Examples

### Create a Discount

```typescript
POST /api/v1/discounts
{
  "code": "SUMMER2024",
  "type": "PERCENTAGE",
  "value": 20,
  "minPurchase": 50,
  "maxUses": 100,
  "startsAt": "2024-06-01T00:00:00Z",
  "endsAt": "2024-08-31T23:59:59Z"
}
```

### Validate a Discount

```typescript
POST /api/v1/discounts/validate
{
  "code": "SUMMER2024",
  "subtotal": 75.00
}
```

Response:
```json
{
  "success": true,
  "data": {
    "discount": { ... },
    "discountAmount": 15.00
  },
  "message": "Discount is valid"
}
```

## Business Logic

### Discount Validation Rules

1. **Code Uniqueness**: Discount codes must be unique per store
2. **Date Range**: Start date must be before end date
3. **Percentage Value**: Must be between 0 and 100
4. **Fixed Value**: Must be positive
5. **Active Period**: Current date must be within start/end dates
6. **Usage Limit**: Used count must not exceed max uses
7. **Minimum Purchase**: Order subtotal must meet minimum requirement

### Auto-Apply Logic

The system automatically applies the highest value discount that meets all criteria:
- `autoApply` flag is true
- Current date is within active period
- Usage limit not exceeded
- Minimum purchase requirement met

## Integration with Orders

The discount service is integrated with the order creation process:

1. During checkout, validate the discount code
2. Calculate the discount amount
3. Apply the discount to the order total
4. Increment the usage count after successful order creation

## Error Handling

The module returns appropriate error codes:

- `DUPLICATE_CODE` (409): Discount code already exists
- `VALIDATION_ERROR` (400): Invalid discount parameters
- `NOT_FOUND` (404): Discount not found
- `INVALID_DISCOUNT` (422): Discount validation failed (expired, usage limit, etc.)

## Requirements Validation

This module implements the following requirements:

- **Requirement 9.1**: Create discounts with percentage, fixed, and free shipping types
- **Requirement 9.2**: Validate discount codes and apply to order totals
- **Requirement 9.3**: Track usage count and enforce limits
- **Requirement 9.4**: Check expiration dates
- **Requirement 9.5**: Auto-apply eligible discounts
