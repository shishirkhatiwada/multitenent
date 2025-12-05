# Multi-Tenancy Middleware

This directory contains middleware for implementing multi-tenant functionality in the eCommerce SaaS platform.

## Tenant Middleware

The tenant middleware (`tenant.middleware.ts`) extracts subdomain information from incoming requests and attaches tenant context to the request object.

### How It Works

1. **Subdomain Extraction**: Extracts the subdomain from the request hostname (e.g., `shishir.myapp.com` → `shishir`)
2. **Store Lookup**: Queries the database to find the store associated with the subdomain
3. **Status Check**: Verifies the store is active (not suspended)
4. **Context Attachment**: Attaches store information to `req.tenant`

### Usage

#### Required Tenant Middleware

Use this when a route MUST have tenant context:

```typescript
import { tenantMiddleware } from './middleware/tenant.middleware';

// Apply to specific routes
router.get('/products', tenantMiddleware, productController.list);

// Apply to all routes in a router
router.use(tenantMiddleware);
```

#### Optional Tenant Middleware

Use this when a route can work with or without tenant context:

```typescript
import { optionalTenantMiddleware } from './middleware/tenant.middleware';

router.get('/search', optionalTenantMiddleware, searchController.search);
```

### Bypassing Tenant Middleware

The middleware automatically bypasses tenant filtering for:
- `localhost` and `127.0.0.1` (development)
- `www` subdomain (main marketing site)
- `admin` subdomain (super admin panel)
- Routes starting with `/api/v1/admin` (super admin endpoints)

### Request Context

After the middleware runs, the request object will have:

```typescript
req.tenant = {
  storeId: string;      // Unique store identifier
  subdomain: string;    // Store subdomain
  store: Store;         // Full store object with subscription info
};
```

### Error Responses

**Store Not Found (404)**:
```json
{
  "success": false,
  "error": {
    "code": "STORE_NOT_FOUND",
    "message": "Store not found"
  }
}
```

**Store Suspended (403)**:
```json
{
  "success": false,
  "error": {
    "code": "STORE_SUSPENDED",
    "message": "This store has been suspended"
  }
}
```

## Tenant-Aware Query Helpers

The `tenant.util.ts` file provides utilities for automatic tenant filtering in database queries.

### Basic Usage

#### Automatic Filtering

```typescript
import { addTenantFilter } from '../utils/tenant.util';

// Automatically adds storeId filter (unless user is super admin)
const products = await prisma.product.findMany({
  where: addTenantFilter(req, {
    status: 'ACTIVE',
  }),
});
```

#### Query Builders

```typescript
import { 
  buildTenantFindManyQuery,
  buildTenantCreateQuery,
  buildTenantUpdateQuery,
} from '../utils/tenant.util';

// Find many with tenant filter
const orders = await prisma.order.findMany(
  buildTenantFindManyQuery(req, { status: 'PAID' })
);

// Create with automatic storeId
const product = await prisma.product.create(
  buildTenantCreateQuery(req, { title: 'New Product', status: 'DRAFT' })
);

// Update with tenant filter
const updated = await prisma.product.update(
  buildTenantUpdateQuery(req, { id: productId }, { title: 'Updated' })
);
```

#### Ownership Validation

```typescript
import { validateTenantOwnership } from '../utils/tenant.util';

// Fetch resource
const product = await prisma.product.findUnique({ where: { id } });

// Validate it belongs to current tenant
try {
  validateTenantOwnership(req, product.storeId);
} catch (error) {
  // Handle unauthorized access
}
```

### Repository Pattern

For complex data access logic, extend the `TenantRepository` base class:

```typescript
import { TenantRepository } from '../utils/tenant.util';

class ProductRepository extends TenantRepository {
  async findAll(filters = {}) {
    return prisma.product.findMany({
      where: this.addTenantFilter(filters),
    });
  }
  
  async findById(id: string) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (product) {
      this.validateOwnership(product.storeId);
    }
    return product;
  }
  
  async create(data) {
    const storeId = this.requireTenant();
    return prisma.product.create({
      data: { ...data, storeId },
    });
  }
}

// Usage in controller
const repository = new ProductRepository(req);
const products = await repository.findAll({ status: 'ACTIVE' });
```

### Super Admin Bypass

Super admins automatically bypass tenant filtering:

```typescript
// If req.user.role === 'SUPER_ADMIN', this returns ALL products
const products = await prisma.product.findMany({
  where: addTenantFilter(req, { status: 'ACTIVE' }),
});

// Super admins can explicitly specify storeId
const product = await prisma.product.create(
  buildTenantCreateQuery(req, data, explicitStoreId)
);
```

### Helper Functions

- `getStoreIdFromRequest(req)` - Get storeId or null for super admin
- `isSuperAdmin(req)` - Check if user is super admin
- `requireTenantContext(req)` - Throw error if no tenant context
- `getStoreIdForCreate(req, explicitStoreId?)` - Get storeId for create operations

## Best Practices

1. **Always use tenant middleware** for store-scoped routes
2. **Use query helpers** instead of manual storeId filtering
3. **Validate ownership** when fetching by unique identifiers
4. **Use repository pattern** for complex data access logic
5. **Test with multiple tenants** to ensure proper isolation
6. **Never trust client-provided storeId** - always use req.tenant.storeId

## Security Considerations

- Tenant middleware runs BEFORE authentication to establish store context
- Always validate resource ownership when using unique identifiers (id, slug)
- Super admin access should be explicitly checked for sensitive operations
- Never expose storeId in public APIs - use subdomain instead
- Log all cross-tenant access attempts for security auditing

## Testing

See `tenant.example.ts` for comprehensive usage examples.

For property-based testing of tenant isolation, see the test suite in `__tests__/tenant.test.ts`.
