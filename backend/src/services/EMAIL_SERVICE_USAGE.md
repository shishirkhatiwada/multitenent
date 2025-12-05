# Email Service Usage Guide

## Overview

The Email Service provides a centralized way to send transactional emails throughout the eCommerce SaaS platform. It uses Nodemailer with SMTP configuration and includes pre-built templates for common email types.

## Configuration

### Environment Variables

Add the following to your `.env` file:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM_EMAIL=noreply@yourdomain.com
SMTP_FROM_NAME=eCommerce SaaS Platform
```

**Note:** If SMTP is not configured, the service will log email attempts to the console instead of sending actual emails.

### Gmail Setup

If using Gmail:
1. Enable 2-factor authentication
2. Generate an App Password: https://myaccount.google.com/apppasswords
3. Use the App Password as `SMTP_PASSWORD`

## Available Email Templates

### 1. Order Confirmation Email

Sent when a customer places an order.

**Validates:** Requirements 17.1

```typescript
import { emailService } from '../../services/email.service';

await emailService.sendOrderConfirmation(
  {
    orderNumber: 'ORD-123456',
    customerName: 'John Doe',
    orderTotal: '$99.99',
    orderItems: [
      {
        name: 'Product Name - Variant',
        quantity: 2,
        price: '$49.99',
      },
    ],
    shippingAddress: 'John Doe\n123 Main St\nCity, State 12345\nCountry',
  },
  'customer@example.com'
);
```

### 2. Welcome Email

Sent when a new customer creates an account.

**Validates:** Requirements 17.2

```typescript
await emailService.sendWelcomeEmail(
  {
    customerName: 'John',
    storeName: 'My Store',
    storeUrl: 'https://mystore.myapp.com',
  },
  'customer@example.com'
);
```

### 3. Low Stock Alert

Sent to store owners when product inventory falls below threshold.

**Validates:** Requirements 17.3

```typescript
await emailService.sendLowStockAlert(
  {
    productName: 'T-Shirt',
    variantTitle: 'Large / Blue',
    currentStock: 5,
    sku: 'TSH-LG-BLU',
    storeOwnerName: 'Store Owner',
  },
  'owner@example.com'
);
```

### 4. Order Status Update

Sent when order status changes (shipped, delivered, etc.).

**Validates:** Requirements 17.4

```typescript
await emailService.sendOrderStatusUpdate(
  {
    orderNumber: 'ORD-123456',
    customerName: 'John Doe',
    status: 'SHIPPED',
    trackingNumber: 'TRACK123456', // Optional
  },
  'customer@example.com'
);
```

### 5. Subscription Notification

Sent for subscription-related events (payment failed, upgraded, cancelled, etc.).

**Validates:** Requirements 17.5

```typescript
await emailService.sendSubscriptionNotification(
  {
    storeOwnerName: 'Store Owner',
    storeName: 'My Store',
    notificationType: 'payment_failed', // or 'subscription_cancelled', 'subscription_upgraded', 'trial_ending'
    details: 'Additional details about the notification',
  },
  'owner@example.com'
);
```

## Integration Examples

### In Order Service

```typescript
// After creating an order
if (order.customer?.email) {
  try {
    await emailService.sendOrderConfirmation(
      {
        orderNumber: order.orderNumber,
        customerName: `${shippingAddress.firstName} ${shippingAddress.lastName}`,
        orderTotal: `$${total.toFixed(2)}`,
        orderItems: order.items.map((item) => ({
          name: `${item.variant.product.title} - ${item.variant.title}`,
          quantity: item.quantity,
          price: `$${Number(item.price).toFixed(2)}`,
        })),
        shippingAddress: formatAddress(shippingAddress),
      },
      order.customer.email
    );
  } catch (error) {
    console.error('Failed to send order confirmation email:', error);
    // Don't fail the order creation if email fails
  }
}
```

### In Customer Service

```typescript
// After creating a customer
try {
  await emailService.sendWelcomeEmail(
    {
      customerName: data.firstName || data.email.split('@')[0],
      storeName: store.name,
      storeUrl: `https://${store.subdomain}.myapp.com`,
    },
    customer.email
  );
} catch (error) {
  console.error('Failed to send welcome email:', error);
}
```

### In Inventory Service

```typescript
// After inventory deduction, check if low stock
if (newInventory <= LOW_STOCK_THRESHOLD && newInventory > 0) {
  emailService.sendLowStockAlert(
    {
      productName: product.title,
      variantTitle: variant.title,
      currentStock: newInventory,
      sku: variant.sku,
      storeOwnerName: storeOwner.name,
    },
    storeOwner.email
  ).catch((error) => {
    console.error('Failed to send low stock alert:', error);
  });
}
```

### In Subscription Service

```typescript
// After payment failure
emailService.sendSubscriptionNotification(
  {
    storeOwnerName: owner.name,
    storeName: store.name,
    notificationType: 'payment_failed',
    details: 'Please update your payment method to avoid service interruption.',
  },
  owner.email
).catch((error) => {
  console.error('Failed to send payment failed email:', error);
});
```

## Error Handling

All email methods are async and may throw errors. Best practices:

1. **Wrap in try-catch**: Don't let email failures break critical operations
2. **Log errors**: Always log email failures for debugging
3. **Async fire-and-forget**: Use `.catch()` for non-critical emails

```typescript
// Critical operation - use try-catch
try {
  await emailService.sendOrderConfirmation(data, email);
} catch (error) {
  console.error('Email failed:', error);
  // Continue with order processing
}

// Non-critical - fire and forget
emailService.sendLowStockAlert(data, email).catch(console.error);
```

## Testing

When SMTP is not configured (e.g., in development), emails are logged to console:

```
📧 Email would be sent to customer@example.com: Order Confirmation - #ORD-123456
```

## Email Templates

All email templates include:
- Responsive HTML design
- Plain text fallback
- Consistent branding
- Clear call-to-action buttons
- Professional formatting

## Future Enhancements

Potential improvements:
- Email queue for better reliability
- Template customization per store
- Email analytics and tracking
- Support for multiple email providers
- Rich text editor for custom templates
- Email preview functionality
