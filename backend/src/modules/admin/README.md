# Super Admin Module

This module provides administrative functionality for managing the entire platform. All endpoints require `SUPER_ADMIN` role.

## Features

- Store management (list, view, suspend, activate, delete)
- Platform-wide analytics aggregation
- User management
- Subscription management
- Custom domain approval
- Activity and error log viewing

## API Endpoints

### Store Management

#### GET /api/v1/admin/stores
Get all stores with metrics and filtering.

**Query Parameters:**
- `status` (optional): Filter by store status (ACTIVE, SUSPENDED, PENDING)
- `tier` (optional): Filter by subscription tier (FREE, BASIC, PRO)
- `search` (optional): Search by store name, subdomain, or owner email
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response:**
```json
{
  "success": true,
  "data": {
    "stores": [
      {
        "id": "store_id",
        "name": "Store Name",
        "subdomain": "storename",
        "customDomain": null,
        "status": "ACTIVE",
        "owner": {
          "id": "user_id",
          "email": "owner@example.com"
        },
        "subscription": {
          "tier": "BASIC",
          "status": "ACTIVE"
        },
        "metrics": {
          "totalOrders": 150,
          "totalRevenue": 15000.00,
          "totalProducts": 50,
          "totalCustomers": 75
        },
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 100,
    "page": 1,
    "limit": 20,
    "hasNext": true
  }
}
```

#### GET /api/v1/admin/stores/:id
Get detailed information about a specific store.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "store_id",
    "name": "Store Name",
    "subdomain": "storename",
    "status": "ACTIVE",
    "metrics": {
      "totalOrders": 150,
      "totalRevenue": 15000.00,
      "totalProducts": 50,
      "totalCustomers": 75
    }
  }
}
```

#### PATCH /api/v1/admin/stores/:id/suspend
Suspend a store (blocks storefront and dashboard access).

**Request Body:**
```json
{
  "reason": "Violation of terms of service"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Store suspended successfully"
}
```

#### PATCH /api/v1/admin/stores/:id/activate
Activate a suspended store.

**Request Body:**
```json
{
  "reason": "Issue resolved"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Store activated successfully"
}
```

#### DELETE /api/v1/admin/stores/:id
Delete a store (currently suspends the store).

**Request Body:**
```json
{
  "reason": "Store owner requested deletion"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Store deleted successfully"
}
```

### Analytics

#### GET /api/v1/admin/analytics
Get platform-wide analytics.

**Response:**
```json
{
  "success": true,
  "data": {
    "totalStores": 500,
    "activeStores": 450,
    "suspendedStores": 50,
    "totalRevenue": 1500000.00,
    "totalOrders": 15000,
    "totalUsers": 600,
    "revenueByTier": [
      {
        "tier": "FREE",
        "revenue": 0,
        "storeCount": 200
      },
      {
        "tier": "BASIC",
        "revenue": 500000.00,
        "storeCount": 250
      },
      {
        "tier": "PRO",
        "revenue": 1000000.00,
        "storeCount": 50
      }
    ],
    "recentStores": [
      {
        "id": "store_id",
        "name": "New Store",
        "subdomain": "newstore",
        "createdAt": "2024-01-15T00:00:00.000Z"
      }
    ],
    "topStores": [
      {
        "id": "store_id",
        "name": "Top Store",
        "subdomain": "topstore",
        "revenue": 50000.00,
        "orderCount": 500
      }
    ]
  }
}
```

### User Management

#### GET /api/v1/admin/users
Get all users with pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response:**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "user_id",
        "email": "user@example.com",
        "role": "STORE_OWNER",
        "emailVerified": true,
        "createdAt": "2024-01-01T00:00:00.000Z",
        "_count": {
          "ownedStores": 1
        }
      }
    ],
    "total": 600,
    "page": 1,
    "limit": 20,
    "hasNext": true
  }
}
```

### Subscription Management

#### GET /api/v1/admin/subscriptions
Get all subscriptions with pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response:**
```json
{
  "success": true,
  "data": {
    "subscriptions": [
      {
        "id": "subscription_id",
        "tier": "BASIC",
        "status": "ACTIVE",
        "store": {
          "id": "store_id",
          "name": "Store Name",
          "subdomain": "storename"
        },
        "currentPeriodStart": "2024-01-01T00:00:00.000Z",
        "currentPeriodEnd": "2024-02-01T00:00:00.000Z"
      }
    ],
    "total": 500,
    "page": 1,
    "limit": 20,
    "hasNext": true
  }
}
```

### Domain Management

#### POST /api/v1/admin/stores/:id/approve-domain
Approve a custom domain for a store.

**Request Body:**
```json
{
  "customDomain": "example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Domain approved successfully"
}
```

### Logs

#### GET /api/v1/admin/logs
Get activity, admin, or error logs with filtering.

**Query Parameters:**
- `type` (optional): Log type (activity, admin, error)
- `storeId` (optional): Filter by store ID
- `userId` (optional): Filter by user ID
- `action` (optional): Filter by action type
- `startDate` (optional): Filter by start date (ISO 8601)
- `endDate` (optional): Filter by end date (ISO 8601)
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50)

**Response:**
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "type": "admin",
        "adminId": "admin_user_id",
        "action": "SUSPEND_STORE",
        "targetType": "store",
        "targetId": "store_id",
        "changes": {
          "status": {
            "from": "ACTIVE",
            "to": "SUSPENDED"
          }
        },
        "reason": "Violation of terms",
        "timestamp": "2024-01-15T10:30:00.000Z"
      }
    ],
    "total": 1000,
    "page": 1,
    "limit": 50,
    "hasNext": true
  }
}
```

## Service Methods

### AdminService

#### `getAllStores(filters)`
Get all stores with metrics and filtering.

#### `getStoreById(storeId)`
Get detailed information about a specific store.

#### `suspendStore(storeId, adminId, reason?)`
Suspend a store and log the action.

#### `activateStore(storeId, adminId, reason?)`
Activate a suspended store and log the action.

#### `deleteStore(storeId, adminId, reason?)`
Delete (suspend) a store and log the action.

#### `getPlatformAnalytics()`
Get platform-wide analytics including revenue, stores, and users.

#### `searchStores(query)`
Search stores by name, subdomain, or owner email.

#### `approveDomain(storeId, customDomain, adminId)`
Approve a custom domain for a store.

#### `getAllUsers(page, limit)`
Get all users with pagination.

#### `getAllSubscriptions(page, limit)`
Get all subscriptions with pagination.

#### `getLogs(filters)`
Get activity, admin, or error logs with filtering.

## Requirements Validated

This module validates the following requirements:

- **12.1**: Super Admin can view all stores with status and metrics
- **12.2**: Super Admin can suspend stores, blocking access
- **12.3**: Super Admin can view platform-wide analytics
- **12.4**: Super Admin can search stores by name, owner, or subdomain
- **12.5**: Super Admin can approve custom domains for stores
- **16.4**: Super Admin can view and filter activity logs

## Admin Audit Trail

All administrative actions are logged to MongoDB's `AdminLog` collection with:
- Admin user ID
- Action performed
- Target resource (store, user, subscription, platform)
- Changes made
- Optional reason
- Timestamp

This provides a complete audit trail for compliance and troubleshooting.

## Security

- All endpoints require authentication via JWT
- All endpoints require `SUPER_ADMIN` role
- Admin actions are logged for audit purposes
- Store suspension immediately blocks access to storefront and dashboard
