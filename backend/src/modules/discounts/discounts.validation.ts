import { z } from 'zod';

export const createDiscountSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Discount code is required').max(50, 'Code must be 50 characters or less'),
    type: z.enum(['PERCENTAGE', 'FIXED', 'FREE_SHIPPING'], {
      errorMap: () => ({ message: 'Invalid discount type' })
    }),
    value: z.number().positive('Value must be positive'),
    minPurchase: z.number().positive('Minimum purchase must be positive').optional(),
    maxUses: z.number().int().positive('Max uses must be a positive integer').optional(),
    autoApply: z.boolean().optional(),
    startsAt: z.string().optional().transform(val => val ? new Date(val) : undefined),
    endsAt: z.string().optional().transform(val => val ? new Date(val) : undefined)
  }).refine(
    (data) => {
      if (data.type === 'PERCENTAGE' && (data.value <= 0 || data.value > 100)) {
        return false;
      }
      return true;
    },
    {
      message: 'Percentage discount must be between 0 and 100',
      path: ['value']
    }
  ).refine(
    (data) => {
      if (data.startsAt && data.endsAt && data.startsAt >= data.endsAt) {
        return false;
      }
      return true;
    },
    {
      message: 'Start date must be before end date',
      path: ['endsAt']
    }
  )
});

export const updateDiscountSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Discount ID is required')
  }),
  body: z.object({
    code: z.string().min(1, 'Discount code is required').max(50, 'Code must be 50 characters or less').optional(),
    type: z.enum(['PERCENTAGE', 'FIXED', 'FREE_SHIPPING'], {
      errorMap: () => ({ message: 'Invalid discount type' })
    }).optional(),
    value: z.number().positive('Value must be positive').optional(),
    minPurchase: z.number().positive('Minimum purchase must be positive').optional().nullable(),
    maxUses: z.number().int().positive('Max uses must be a positive integer').optional().nullable(),
    autoApply: z.boolean().optional(),
    startsAt: z.string().optional().nullable().transform(val => val ? new Date(val) : undefined),
    endsAt: z.string().optional().nullable().transform(val => val ? new Date(val) : undefined)
  })
});

export const getDiscountSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Discount ID is required')
  })
});

export const deleteDiscountSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Discount ID is required')
  })
});

export const validateDiscountSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Discount code is required'),
    subtotal: z.number().positive('Subtotal must be positive')
  })
});

export const getDiscountsSchema = z.object({
  query: z.object({
    active: z.string().optional().transform(val => val === 'true')
  }).optional()
});

export type CreateDiscountInput = z.infer<typeof createDiscountSchema>['body'];
export type UpdateDiscountInput = z.infer<typeof updateDiscountSchema>['body'];
export type ValidateDiscountInput = z.infer<typeof validateDiscountSchema>['body'];
