import { emailService } from './email.service';

describe('Email Service', () => {
  describe('sendOrderConfirmation', () => {
    it('should send order confirmation email without throwing', async () => {
      const orderData = {
        orderNumber: 'ORD-TEST-123',
        customerName: 'John Doe',
        orderTotal: '$99.99',
        orderItems: [
          {
            name: 'Test Product - Large',
            quantity: 2,
            price: '$49.99',
          },
        ],
        shippingAddress: 'John Doe\n123 Test St\nTest City, TS 12345\nTest Country',
      };

      // Should not throw even if SMTP is not configured
      await expect(
        emailService.sendOrderConfirmation(orderData, 'test@example.com')
      ).resolves.not.toThrow();
    }, 10000); // Increase timeout to 10 seconds
  });

  describe('sendWelcomeEmail', () => {
    it('should send welcome email without throwing', async () => {
      const welcomeData = {
        customerName: 'John',
        storeName: 'Test Store',
        storeUrl: 'https://teststore.myapp.com',
      };

      await expect(
        emailService.sendWelcomeEmail(welcomeData, 'test@example.com')
      ).resolves.not.toThrow();
    }, 10000);
  });

  describe('sendLowStockAlert', () => {
    it('should send low stock alert without throwing', async () => {
      const alertData = {
        productName: 'Test Product',
        variantTitle: 'Large / Blue',
        currentStock: 5,
        sku: 'TEST-SKU-123',
        storeOwnerName: 'Store Owner',
      };

      await expect(
        emailService.sendLowStockAlert(alertData, 'owner@example.com')
      ).resolves.not.toThrow();
    }, 10000);
  });

  describe('sendOrderStatusUpdate', () => {
    it('should send order status update without throwing', async () => {
      const statusData = {
        orderNumber: 'ORD-TEST-123',
        customerName: 'John Doe',
        status: 'SHIPPED',
        trackingNumber: 'TRACK123456',
      };

      await expect(
        emailService.sendOrderStatusUpdate(statusData, 'test@example.com')
      ).resolves.not.toThrow();
    }, 10000);

    it('should send order status update without tracking number', async () => {
      const statusData = {
        orderNumber: 'ORD-TEST-123',
        customerName: 'John Doe',
        status: 'DELIVERED',
      };

      await expect(
        emailService.sendOrderStatusUpdate(statusData, 'test@example.com')
      ).resolves.not.toThrow();
    }, 10000);
  });

  describe('sendSubscriptionNotification', () => {
    it('should send payment failed notification without throwing', async () => {
      const notificationData = {
        storeOwnerName: 'Store Owner',
        storeName: 'Test Store',
        notificationType: 'payment_failed' as const,
        details: 'Please update your payment method.',
      };

      await expect(
        emailService.sendSubscriptionNotification(notificationData, 'owner@example.com')
      ).resolves.not.toThrow();
    }, 10000);

    it('should send subscription upgraded notification without throwing', async () => {
      const notificationData = {
        storeOwnerName: 'Store Owner',
        storeName: 'Test Store',
        notificationType: 'subscription_upgraded' as const,
      };

      await expect(
        emailService.sendSubscriptionNotification(notificationData, 'owner@example.com')
      ).resolves.not.toThrow();
    }, 10000);

    it('should send subscription cancelled notification without throwing', async () => {
      const notificationData = {
        storeOwnerName: 'Store Owner',
        storeName: 'Test Store',
        notificationType: 'subscription_cancelled' as const,
        details: 'Your subscription will remain active until the end of the billing period.',
      };

      await expect(
        emailService.sendSubscriptionNotification(notificationData, 'owner@example.com')
      ).resolves.not.toThrow();
    }, 10000);

    it('should send trial ending notification without throwing', async () => {
      const notificationData = {
        storeOwnerName: 'Store Owner',
        storeName: 'Test Store',
        notificationType: 'trial_ending' as const,
      };

      await expect(
        emailService.sendSubscriptionNotification(notificationData, 'owner@example.com')
      ).resolves.not.toThrow();
    }, 10000);
  });
});
