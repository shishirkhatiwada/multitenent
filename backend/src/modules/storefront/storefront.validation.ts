import { z } from 'zod';

/**
 * Validation schema for listing storefront products
 */
export const listStorefrontProductsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
    categoryId: z.string().uuid().optional(),
    collectionId: z.string().uuid().optional(),
    search: z.string().optional(),
    minPrice: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
    maxPrice: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
    inStock: z.enum(['true', 'false']).optional(),
  }),
});

/**
 * Validation schema for getting a product by slug
 */
export const getStorefrontProductSchema = z.object({
  params: z.object({
    slug: z.string().min(1),
  }),
});

/**
 * Validation schema for getting a collection by slug
 */
export const getStorefrontCollectionSchema = z.object({
  params: z.object({
    slug: z.string().min(1),
  }),
});
