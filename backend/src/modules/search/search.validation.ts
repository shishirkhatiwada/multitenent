import { z } from 'zod';

/**
 * Search products validation schema
 */
export const searchProductsSchema = z.object({
  query: z.object({
    q: z.string().optional(),
    query: z.string().optional(),
    categoryId: z.string().optional(),
    minPrice: z
      .string()
      .optional()
      .transform((val) => (val ? parseFloat(val) : undefined))
      .refine((val) => val === undefined || val >= 0, {
        message: 'Minimum price must be non-negative',
      }),
    maxPrice: z
      .string()
      .optional()
      .transform((val) => (val ? parseFloat(val) : undefined))
      .refine((val) => val === undefined || val >= 0, {
        message: 'Maximum price must be non-negative',
      }),
    inStock: z
      .string()
      .optional()
      .transform((val) => val === 'true'),
    page: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 1))
      .refine((val) => val >= 1, {
        message: 'Page must be at least 1',
      }),
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 20))
      .refine((val) => val >= 1 && val <= 100, {
        message: 'Limit must be between 1 and 100',
      }),
  }),
});

export type SearchProductsInput = z.infer<typeof searchProductsSchema>['query'];
