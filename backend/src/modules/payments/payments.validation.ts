import { z } from 'zod';

export const createStripeIntentSchema = z.object({
  body: z.object({
    orderId: z.string().min(1, 'Order ID is required'),
    amount: z.number().positive('Amount must be positive'),
    currency: z.string().optional().default('usd'),
    metadata: z.record(z.string()).optional(),
  }),
});

export const initiateKhaltiSchema = z.object({
  body: z.object({
    orderId: z.string().min(1, 'Order ID is required'),
    amount: z.number().positive('Amount must be positive'),
    productIdentity: z.string().min(1, 'Product identity is required'),
    productName: z.string().min(1, 'Product name is required'),
    productUrl: z.string().url().optional(),
    customerInfo: z
      .object({
        name: z.string(),
        email: z.string().email(),
        phone: z.string(),
      })
      .optional(),
  }),
});

export const initiateEsewaSchema = z.object({
  body: z.object({
    orderId: z.string().min(1, 'Order ID is required'),
    amount: z.number().positive('Amount must be positive'),
    taxAmount: z.number().nonnegative().optional(),
    serviceCharge: z.number().nonnegative().optional(),
    deliveryCharge: z.number().nonnegative().optional(),
    productCode: z.string().optional(),
    successUrl: z.string().url('Success URL must be a valid URL'),
    failureUrl: z.string().url('Failure URL must be a valid URL'),
  }),
});

export const getPaymentsSchema = z.object({
  query: z.object({
    status: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
    method: z.enum(['STRIPE', 'KHALTI', 'ESEWA', 'COD']).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});
