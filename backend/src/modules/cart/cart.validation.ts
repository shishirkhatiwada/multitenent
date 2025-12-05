import { z } from 'zod';

export const addToCartSchema = z.object({
  body: z.object({
    variantId: z.string().min(1, 'Variant ID is required'),
    quantity: z.number().int().min(1, 'Quantity must be at least 1')
  })
});

export const updateCartItemSchema = z.object({
  params: z.object({
    itemId: z.string().min(1, 'Item ID is required')
  }),
  body: z.object({
    quantity: z.number().int().min(1, 'Quantity must be at least 1')
  })
});

export const removeCartItemSchema = z.object({
  params: z.object({
    itemId: z.string().min(1, 'Item ID is required')
  })
});

export const checkoutSchema = z.object({
  body: z.object({
    shippingAddress: z.object({
      firstName: z.string().min(1, 'First name is required'),
      lastName: z.string().min(1, 'Last name is required'),
      address1: z.string().min(1, 'Address is required'),
      address2: z.string().optional(),
      city: z.string().min(1, 'City is required'),
      state: z.string().optional(),
      postalCode: z.string().min(1, 'Postal code is required'),
      country: z.string().min(1, 'Country is required'),
      phone: z.string().min(1, 'Phone is required')
    }),
    billingAddress: z.object({
      firstName: z.string().min(1, 'First name is required'),
      lastName: z.string().min(1, 'Last name is required'),
      address1: z.string().min(1, 'Address is required'),
      address2: z.string().optional(),
      city: z.string().min(1, 'City is required'),
      state: z.string().optional(),
      postalCode: z.string().min(1, 'Postal code is required'),
      country: z.string().min(1, 'Country is required'),
      phone: z.string().min(1, 'Phone is required')
    }),
    paymentMethod: z.enum(['STRIPE', 'KHALTI', 'ESEWA', 'COD'], {
      errorMap: () => ({ message: 'Invalid payment method' })
    }),
    discountCode: z.string().optional()
  })
});

export type AddToCartInput = z.infer<typeof addToCartSchema>['body'];
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>['body'];
export type CheckoutInput = z.infer<typeof checkoutSchema>['body'];
