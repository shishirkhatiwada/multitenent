import { z } from 'zod';

const addressSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  address: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  postalCode: z.string().min(1, 'Postal code is required'),
  country: z.string().min(1, 'Country is required'),
  phone: z.string().min(1, 'Phone is required'),
});

export const createOrderSchema = z.object({
  body: z.object({
    customerId: z.string().optional(),
    paymentMethod: z.enum(['STRIPE', 'KHALTI', 'ESEWA', 'COD']),
    items: z
      .array(
        z.object({
          variantId: z.string().min(1, 'Variant ID is required'),
          quantity: z.number().int().positive('Quantity must be positive'),
          price: z.number().positive('Price must be positive'),
        })
      )
      .min(1, 'At least one item is required'),
    shippingAddress: addressSchema,
    billingAddress: addressSchema,
    discountCode: z.string().optional(),
    shipping: z.number().nonnegative().optional(),
    tax: z.number().nonnegative().optional(),
    notes: z.string().optional(),
  }),
});

export const updateOrderSchema = z.object({
  body: z.object({
    status: z
      .enum(['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'])
      .optional(),
    paymentStatus: z
      .enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'])
      .optional(),
    notes: z.string().optional(),
  }),
});

export const createRefundSchema = z.object({
  body: z.object({
    amount: z.number().positive('Refund amount must be positive'),
    reason: z.string().optional(),
  }),
});

export const orderFiltersSchema = z.object({
  query: z.object({
    status: z.string().optional(),
    paymentStatus: z.string().optional(),
    customerId: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    search: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});
