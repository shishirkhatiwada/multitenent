# Analytics Module

This module provides comprehensive analytics functionality for the eCommerce SaaS platform, including sales metrics, order analytics, trending products, revenue time-series data, and visitor tracking.

## Features

### 1. Analytics Overview
- Total sales (revenue from paid orders)
- Total order count
- Total customer count
- Conversion rate (orders / unique visitors)
- Average order value

### 2. Sales Metrics
- Total revenue for a date range
- Order count
- Average order value
- Period information

### 3. Order Metrics
- Breakdown by order status:
  - Total orders
  - Pending orders
  - Paid orders
  - Shipped orders
  - Delivered orders
  - Cancelled orders

### 4. Trending Products
- Products ranked by sales volume
- Configurable limit (default: 10)
- Includes:
  - Product ID, title, and slug
  - Total units sold
  - Number of orders
  - Total revenue

### 5. Revenue Time-Series
- Revenue data aggregated by interval (day/week/month)
- Includes order count per interval
- Useful for charts and graphs

### 6. Visitor Analytics
- Total page views
- Unique visitors
- Product views
- Add to cart events
- Search events

### 7. Event Tracking
- Track custom analytics events:
  - `page_view` - Page visits
  - `product_view` - Product detail views
  - `add_to_cart` - Items added to cart
  - `purchase` - Completed purchases
  - `search` - Search queries

## API Endpoints

### GET /api/v1/analytics/overview
Get analytics overview for a store.

**Query Parameters:**
- `startDate` (optional): ISO 8601 datetime
- `endDate` (optional): ISO 8601 datetime

**Access:** STORE_OWNER, SUPER_ADMIN

**Response:**
```json
{
  "success": true,
  "data": {
    "totalSales": 15000.50,
    "totalOrders": 125,
    "totalCustomers": 87,
    "conversionRate": 3.45,
    "averageOrderValue": 120.00
  }
}
```

### GET /api/v1/analytics/sales
Get sales metrics for a store.

**Query Parameters:**
- `startDate` (optional): ISO 8601 datetime
- `endDate` (optional): ISO 8601 datetime

**Access:** STORE_OWNER, SUPER_ADMIN

**Response:**
```json
{
  "success": true,
  "data": {
    "totalRevenue": 15000.50,
    "orderCount": 125,
    "averageOrderValue": 120.00,
    "period": {
      "startDate": "2024-01-01T00:00:00.000Z",
      "endDate": "2024-12-31T23:59:59.999Z"
    }
  }
}
```

### GET /api/v1/analytics/orders
Get order metrics breakdown by status.

**Query Parameters:**
- `startDate` (optional): ISO 8601 datetime
- `endDate` (optional): ISO 8601 datetime

**Access:** STORE_OWNER, SUPER_ADMIN

**Response:**
```json
{
  "success": true,
  "data": {
    "totalOrders": 125,
    "pendingOrders": 10,
    "paidOrders": 85,
    "shippedOrders": 20,
    "deliveredOrders": 100,
    "cancelledOrders": 5
  }
}
```

### GET /api/v1/analytics/products/trending
Get trending products based on sales volume.

**Query Parameters:**
- `limit` (optional): Number of products to return (default: 10)
- `startDate` (optional): ISO 8601 datetime
- `endDate` (optional): ISO 8601 datetime

**Access:** STORE_OWNER, SUPER_ADMIN

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "productId": "clx123abc",
      "productTitle": "Premium T-Shirt",
      "productSlug": "premium-t-shirt",
      "totalSales": 150,
      "orderCount": 75,
      "revenue": 3750.00
    }
  ]
}
```

### GET /api/v1/analytics/revenue
Get revenue time-series data.

**Query Parameters:**
- `startDate` (required): ISO 8601 datetime
- `endDate` (required): ISO 8601 datetime
- `interval` (optional): 'day' | 'week' | 'month' (default: 'day')

**Access:** STORE_OWNER, SUPER_ADMIN

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "date": "2024-01-01",
      "revenue": 1250.00,
      "orderCount": 15
    },
    {
      "date": "2024-01-02",
      "revenue": 980.50,
      "orderCount": 12
    }
  ]
}
```

### GET /api/v1/analytics/visitors
Get visitor analytics.

**Query Parameters:**
- `startDate` (optional): ISO 8601 datetime
- `endDate` (optional): ISO 8601 datetime

**Access:** STORE_OWNER, SUPER_ADMIN

**Response:**
```json
{
  "success": true,
  "data": {
    "totalPageViews": 5420,
    "uniqueVisitors": 1234,
    "productViews": 2150,
    "addToCartEvents": 345,
    "searchEvents": 567
  }
}
```

### POST /api/v1/analytics/events
Track analytics event.

**Access:** Public (for storefront tracking)

**Request Body:**
```json
{
  "eventType": "product_view",
  "sessionId": "sess_abc123xyz",
  "customerId": "cust_123",
  "metadata": {
    "productId": "prod_456",
    "category": "Electronics"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Event tracked successfully",
  "data": {
    "tracked": true
  }
}
```

## Data Storage

### PostgreSQL (via Prisma)
- Order data for sales and revenue calculations
- Product data for trending products
- Customer data for customer counts

### MongoDB (via Mongoose)
- Analytics events (page views, product views, etc.)
- Automatically expires events after 90 days (TTL index)

## Tenant Scoping

All analytics queries are automatically scoped to the store's `storeId` from the tenant middleware. This ensures:
- Store owners only see their own analytics
- Data isolation between stores
- Super admins can access any store's analytics

## Performance Considerations

1. **Indexes**: MongoDB collections have compound indexes for efficient querying
2. **Aggregation**: Uses Prisma aggregations for efficient calculations
3. **TTL**: Old analytics events are automatically deleted after 90 days
4. **Caching**: Consider implementing Redis caching for frequently accessed metrics

## Usage Example

```typescript
import { AnalyticsService } from './modules/analytics';

const analyticsService = new AnalyticsService();

// Get overview for last 30 days
const startDate = new Date();
startDate.setDate(startDate.getDate() - 30);
const overview = await analyticsService.getOverview(storeId, startDate, new Date());

// Get trending products
const trending = await analyticsService.getTrendingProducts(storeId, 5);

// Track an event
await analyticsService.trackEvent(storeId, {
  eventType: 'product_view',
  sessionId: 'sess_123',
  metadata: { productId: 'prod_456' }
});
```

## Requirements Validation

This module validates the following requirements:

- **Requirement 10.1**: Analytics overview with sales, orders, and conversion rate
- **Requirement 10.2**: Tenant-scoped analytics (all queries filtered by storeId)
- **Requirement 10.3**: Trending products ranked by sales volume
- **Requirement 10.4**: Revenue time-series aggregation with configurable intervals
- **Requirement 10.5**: Visitor tracking event storage in MongoDB

## Correctness Properties

The following properties are validated by this implementation:

- **Property 37**: Analytics tenant scoping - All metrics calculated only from storeId data
- **Property 38**: Trending products ranking - Products ranked by sales volume in descending order
- **Property 39**: Revenue time-series aggregation - Revenue aggregatable by day/week/month
- **Property 40**: Analytics event persistence - Events stored with storeId, type, and timestamp
