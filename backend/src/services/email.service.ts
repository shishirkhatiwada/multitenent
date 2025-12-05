import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

interface OrderConfirmationData {
  orderNumber: string;
  customerName: string;
  orderTotal: string;
  orderItems: Array<{
    name: string;
    quantity: number;
    price: string;
  }>;
  shippingAddress: string;
}

interface WelcomeEmailData {
  customerName: string;
  storeName: string;
  storeUrl: string;
}

interface LowStockAlertData {
  productName: string;
  variantTitle: string;
  currentStock: number;
  sku: string;
  storeOwnerName: string;
}

interface OrderStatusUpdateData {
  orderNumber: string;
  customerName: string;
  status: string;
  trackingNumber?: string;
}

interface SubscriptionNotificationData {
  storeOwnerName: string;
  storeName: string;
  notificationType: 'payment_failed' | 'subscription_cancelled' | 'subscription_upgraded' | 'trial_ending';
  details?: string;
}

class EmailService {
  private transporter: Transporter | null = null;
  private isConfigured: boolean = false;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter(): void {
    // Check if SMTP is configured
    if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_USER || !env.SMTP_PASSWORD) {
      console.warn('⚠️  SMTP not configured. Email notifications will be disabled.');
      this.isConfigured = false;
      return;
    }

    try {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: parseInt(env.SMTP_PORT),
        secure: parseInt(env.SMTP_PORT) === 465, // true for 465, false for other ports
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASSWORD,
        },
      });

      this.isConfigured = true;
      console.log('✅ Email service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize email service:', error);
      this.isConfigured = false;
    }
  }

  private async sendEmail(options: EmailOptions): Promise<void> {
    if (!this.isConfigured || !this.transporter) {
      console.log(`📧 Email would be sent to ${options.to}: ${options.subject}`);
      return;
    }

    try {
      const mailOptions = {
        from: `${env.SMTP_FROM_NAME} <${env.SMTP_FROM_EMAIL || env.SMTP_USER}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Email sent successfully to ${options.to}`);
    } catch (error) {
      console.error(`❌ Failed to send email to ${options.to}:`, error);
      throw error;
    }
  }

  /**
   * Send order confirmation email to customer
   * Validates: Requirements 17.1
   */
  async sendOrderConfirmation(data: OrderConfirmationData, recipientEmail: string): Promise<void> {
    const itemsHtml = data.orderItems
      .map(
        (item) => `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.name}</td>
          <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
          <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${item.price}</td>
        </tr>
      `
      )
      .join('');

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Order Confirmation</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Order Confirmation</h1>
          </div>
          
          <p>Hi ${data.customerName},</p>
          
          <p>Thank you for your order! We're excited to let you know that we've received your order and it's being processed.</p>
          
          <div style="background-color: #e8f4f8; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h2 style="margin-top: 0; color: #2c3e50;">Order #${data.orderNumber}</h2>
          </div>
          
          <h3 style="color: #2c3e50;">Order Details</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <thead>
              <tr style="background-color: #f8f9fa;">
                <th style="padding: 10px; text-align: left; border-bottom: 2px solid #dee2e6;">Item</th>
                <th style="padding: 10px; text-align: center; border-bottom: 2px solid #dee2e6;">Quantity</th>
                <th style="padding: 10px; text-align: right; border-bottom: 2px solid #dee2e6;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2" style="padding: 10px; text-align: right; font-weight: bold;">Total:</td>
                <td style="padding: 10px; text-align: right; font-weight: bold; font-size: 1.2em;">${data.orderTotal}</td>
              </tr>
            </tfoot>
          </table>
          
          <h3 style="color: #2c3e50;">Shipping Address</h3>
          <p style="background-color: #f8f9fa; padding: 15px; border-radius: 5px;">
            ${data.shippingAddress}
          </p>
          
          <p>We'll send you another email when your order ships.</p>
          
          <p>If you have any questions, please don't hesitate to contact us.</p>
          
          <p>Best regards,<br>The Team</p>
        </body>
      </html>
    `;

    const text = `
Order Confirmation

Hi ${data.customerName},

Thank you for your order! We've received your order and it's being processed.

Order #${data.orderNumber}

Order Details:
${data.orderItems.map((item) => `${item.name} x ${item.quantity} - ${item.price}`).join('\n')}

Total: ${data.orderTotal}

Shipping Address:
${data.shippingAddress}

We'll send you another email when your order ships.

Best regards,
The Team
    `;

    await this.sendEmail({
      to: recipientEmail,
      subject: `Order Confirmation - #${data.orderNumber}`,
      html,
      text,
    });
  }

  /**
   * Send welcome email to new customer
   * Validates: Requirements 17.2
   */
  async sendWelcomeEmail(data: WelcomeEmailData, recipientEmail: string): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Welcome</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Welcome to ${data.storeName}!</h1>
          </div>
          
          <p>Hi ${data.customerName},</p>
          
          <p>Welcome to ${data.storeName}! We're thrilled to have you as part of our community.</p>
          
          <p>Your account has been successfully created, and you can now enjoy all the benefits of being a registered customer:</p>
          
          <ul style="line-height: 2;">
            <li>Track your orders</li>
            <li>Save items to your wishlist</li>
            <li>Faster checkout</li>
            <li>Exclusive offers and updates</li>
          </ul>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${data.storeUrl}" style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Start Shopping</a>
          </div>
          
          <p>If you have any questions or need assistance, feel free to reach out to us.</p>
          
          <p>Happy shopping!</p>
          
          <p>Best regards,<br>${data.storeName} Team</p>
        </body>
      </html>
    `;

    const text = `
Welcome to ${data.storeName}!

Hi ${data.customerName},

Welcome to ${data.storeName}! We're thrilled to have you as part of our community.

Your account has been successfully created, and you can now enjoy all the benefits of being a registered customer:
- Track your orders
- Save items to your wishlist
- Faster checkout
- Exclusive offers and updates

Visit us at: ${data.storeUrl}

If you have any questions or need assistance, feel free to reach out to us.

Happy shopping!

Best regards,
${data.storeName} Team
    `;

    await this.sendEmail({
      to: recipientEmail,
      subject: `Welcome to ${data.storeName}!`,
      html,
      text,
    });
  }

  /**
   * Send low stock alert to store owner
   * Validates: Requirements 17.3
   */
  async sendLowStockAlert(data: LowStockAlertData, recipientEmail: string): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Low Stock Alert</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #fff3cd; padding: 20px; border-radius: 5px; margin-bottom: 20px; border-left: 4px solid #ffc107;">
            <h1 style="color: #856404; margin: 0;">⚠️ Low Stock Alert</h1>
          </div>
          
          <p>Hi ${data.storeOwnerName},</p>
          
          <p>This is an automated alert to notify you that one of your products is running low on stock.</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #2c3e50;">Product Details</h3>
            <p style="margin: 5px 0;"><strong>Product:</strong> ${data.productName}</p>
            <p style="margin: 5px 0;"><strong>Variant:</strong> ${data.variantTitle}</p>
            <p style="margin: 5px 0;"><strong>SKU:</strong> ${data.sku}</p>
            <p style="margin: 5px 0;"><strong>Current Stock:</strong> <span style="color: #dc3545; font-weight: bold;">${data.currentStock} units</span></p>
          </div>
          
          <p>Please consider restocking this item to avoid running out of inventory.</p>
          
          <p>Best regards,<br>Your eCommerce Platform</p>
        </body>
      </html>
    `;

    const text = `
Low Stock Alert

Hi ${data.storeOwnerName},

This is an automated alert to notify you that one of your products is running low on stock.

Product Details:
- Product: ${data.productName}
- Variant: ${data.variantTitle}
- SKU: ${data.sku}
- Current Stock: ${data.currentStock} units

Please consider restocking this item to avoid running out of inventory.

Best regards,
Your eCommerce Platform
    `;

    await this.sendEmail({
      to: recipientEmail,
      subject: `⚠️ Low Stock Alert: ${data.productName}`,
      html,
      text,
    });
  }

  /**
   * Send order status update to customer
   * Validates: Requirements 17.4
   */
  async sendOrderStatusUpdate(data: OrderStatusUpdateData, recipientEmail: string): Promise<void> {
    const statusMessages: Record<string, string> = {
      PAID: 'Your payment has been confirmed and your order is being processed.',
      PROCESSING: 'Your order is currently being prepared for shipment.',
      SHIPPED: 'Great news! Your order has been shipped and is on its way to you.',
      DELIVERED: 'Your order has been delivered. We hope you enjoy your purchase!',
      CANCELLED: 'Your order has been cancelled as requested.',
      REFUNDED: 'Your order has been refunded. The amount will be credited to your account shortly.',
    };

    const statusMessage = statusMessages[data.status] || 'Your order status has been updated.';

    const trackingHtml = data.trackingNumber
      ? `
      <div style="background-color: #e8f4f8; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p style="margin: 0;"><strong>Tracking Number:</strong> ${data.trackingNumber}</p>
      </div>
    `
      : '';

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Order Status Update</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Order Status Update</h1>
          </div>
          
          <p>Hi ${data.customerName},</p>
          
          <p>Your order <strong>#${data.orderNumber}</strong> status has been updated to: <strong>${data.status}</strong></p>
          
          <p>${statusMessage}</p>
          
          ${trackingHtml}
          
          <p>If you have any questions about your order, please don't hesitate to contact us.</p>
          
          <p>Best regards,<br>The Team</p>
        </body>
      </html>
    `;

    const text = `
Order Status Update

Hi ${data.customerName},

Your order #${data.orderNumber} status has been updated to: ${data.status}

${statusMessage}

${data.trackingNumber ? `Tracking Number: ${data.trackingNumber}` : ''}

If you have any questions about your order, please don't hesitate to contact us.

Best regards,
The Team
    `;

    await this.sendEmail({
      to: recipientEmail,
      subject: `Order Update - #${data.orderNumber}`,
      html,
      text,
    });
  }

  /**
   * Send subscription notification to store owner
   * Validates: Requirements 17.5
   */
  async sendSubscriptionNotification(data: SubscriptionNotificationData, recipientEmail: string): Promise<void> {
    const notificationContent: Record<string, { title: string; message: string; color: string }> = {
      payment_failed: {
        title: 'Payment Failed',
        message: `We were unable to process your subscription payment for ${data.storeName}. Please update your payment method to avoid service interruption.`,
        color: '#dc3545',
      },
      subscription_cancelled: {
        title: 'Subscription Cancelled',
        message: `Your subscription for ${data.storeName} has been cancelled. You will continue to have access until the end of your current billing period.`,
        color: '#6c757d',
      },
      subscription_upgraded: {
        title: 'Subscription Upgraded',
        message: `Congratulations! Your subscription for ${data.storeName} has been successfully upgraded. You now have access to additional features.`,
        color: '#28a745',
      },
      trial_ending: {
        title: 'Trial Ending Soon',
        message: `Your trial period for ${data.storeName} is ending soon. Subscribe to continue enjoying all the features.`,
        color: '#ffc107',
      },
    };

    const content = notificationContent[data.notificationType] || {
      title: 'Subscription Update',
      message: 'Your subscription has been updated.',
      color: '#007bff',
    };

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${content.title}</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: ${content.color}; padding: 20px; border-radius: 5px; margin-bottom: 20px;">
            <h1 style="color: white; margin: 0;">${content.title}</h1>
          </div>
          
          <p>Hi ${data.storeOwnerName},</p>
          
          <p>${content.message}</p>
          
          ${data.details ? `<p>${data.details}</p>` : ''}
          
          <p>If you have any questions or need assistance, please contact our support team.</p>
          
          <p>Best regards,<br>Your eCommerce Platform Team</p>
        </body>
      </html>
    `;

    const text = `
${content.title}

Hi ${data.storeOwnerName},

${content.message}

${data.details || ''}

If you have any questions or need assistance, please contact our support team.

Best regards,
Your eCommerce Platform Team
    `;

    await this.sendEmail({
      to: recipientEmail,
      subject: `${content.title} - ${data.storeName}`,
      html,
      text,
    });
  }
}

// Export singleton instance
export const emailService = new EmailService();
