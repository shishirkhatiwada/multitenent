# Customer Management Module

This module handles customer management functionality for the eCommerce SaaS platform.

## Features

- Create and manage customers with store association
- Update customer information
- Customer tag management
- Customer notes with metadata (timestamp and author)
- Get customer order history
- Customer statistics (total orders, total spent, average order value)
- Tenant-scoped customer data (customers are isolated by storeId)

## API Endpoints

### GET /api/v1/customers
Get all customers with filters and pagination

**Query Parameters:**
- `search` (optional): Search by email, first name, last name, or phone
- `tags` (optional): Filter by tags (comma-separated)
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20, max: 100)

**Response:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 50,
    "hasNext": true
  }
}
```

### POST /api/v1/customers
Create a new customer

**Request Body:**
```json
{
  "userId": "optional-user-id",
  "email": "customer@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890",
  "tags": ["vip", "wholesale"],
  "notes": "Initial notes"
}
```

### GET /api/v1/customers/:id
Get customer by ID

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "email": "customer@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+1234567890",
    "tags": ["vip"],
    "notes": "...",
    "orders": [...],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### PATCH /api/v1/customers/:id
Update customer

**Request Body:**
```json
{
  "email": "newemail@example.com",
  "firstName": "Jane",
  "lastName": "Smith",
  "phone": "+0987654321"
}
```

### DELETE /api/v1/customers/:id
Delete customer

### GET /api/v1/customers/:id/orders
Get customer order history with pagination

**Query Parameters:**
- `page` (optional): Page number
- `limit` (optional): Items per page

### POST /api/v1/customers/:id/tags
Add tag to customer

**Request Body:**
```json
{
  "tag": "vip"
}
```

### DELETE /api/v1/customers/:id/tags/:tag
Remove tag from customer

### POST /api/v1/customers/:id/notes
Add note to customer with metadata

**Request Body:**
```json
{
  "note": "Customer requested expedited shipping"
}
```

**Note:** The note is automatically enriched with:
- `authorId`: ID of the user adding the note
- `timestamp`: ISO 8601 timestamp

### GET /api/v1/customers/:id/stats
Get customer statistics

**Response:**
```json
{
  "success": true,
  "data": {
    "totalOrders": 15,
    "totalSpent": 1250.50,
    "averageOrderValue": 83.37
  }
}
```

## Requirements Validation

This module implements the following requirements from the specification:

### Requirement 7.1: Customer Store Association
✅ Customers are created with store association (storeId)
✅ Customer email is unique per store (composite unique constraint)

### Requirement 7.2: Customer Order History
✅ Complete order history is retrievable through customer profile
✅ Orders are paginated and sorted by creation date

### Requirement 7.3: Customer Tag Management
✅ Tags can be added to customers
✅ Tags can be removed from customers
✅ Tags are stored as an array and queryable

### Requirement 7.4: Customer Notes with Metadata
✅ Notes include timestamp
✅ Notes include author information (authorId)
✅ Notes are stored with full metadata

### Requirement 7.5: Customer Tenant Isolation
✅ All customer queries are filtered by storeId
✅ Store owners can only access customers from their store
✅ Super admins can bypass tenant filtering (handled by RBAC middleware)

## Data Model

The Customer model includes:
- `id`: Unique identifier
- `storeId`: Store association (tenant isolation)
- `userId`: Optional link to User account
- `email`: Customer email (unique per store)
- `firstName`: Customer first name
- `lastName`: Customer last name
- `phone`: Customer phone number
- `tags`: Array of tags
- `notes`: JSON string containing array of note objects with metadata
- `createdAt`: Creation timestamp
- `updatedAt`: Last update timestamp

## Security

- All routes require authentication (`authenticate` middleware)
- All routes require tenant context (`tenantMiddleware`)
- Only STORE_OWNER and SUPER_ADMIN roles can access customer management
- Customer data is automatically scoped to the authenticated store
- Email uniqueness is enforced per store (not globally)

## Error Handling

The module handles the following error cases:
- Customer not found (404)
- Duplicate email within store (409)
- Tag already exists (409)
- Tag not found (404)
- Missing required fields (400)
- Unauthorized access (401)
- Insufficient permissions (403)

## Testing

To test the customer module:

```bash
# Run all tests
npm test

# Run customer-specific tests
npm test -- customers
```

## Usage Example

```typescript
import { CustomerService } from './modules/customers';

const customerService = new CustomerService();

// Create a customer
const customer = await customerService.createCustomer('store-id', {
  email: 'customer@example.com',
  firstName: 'John',
  lastName: 'Doe',
  phone: '+1234567890',
  tags: ['vip'],
});

// Get customer with order history
const customerWithOrders = await customerService.getCustomerById(
  customer.id,
  'store-id'
);

// Add a note
await customerService.addCustomerNote(customer.id, 'store-id', {
  note: 'Customer prefers morning deliveries',
  authorId: 'user-id',
});

// Get customer statistics
const stats = await customerService.getCustomerStats(customer.id, 'store-id');
console.log(`Total spent: $${stats.totalSpent}`);
```
