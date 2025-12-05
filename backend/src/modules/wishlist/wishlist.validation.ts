import { z } from 'zod';

export const addToWishlistSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Product ID is required'),
  }),
});

export const moveToCartSchema = z.object({
  body: z.object({
    variantId: z.string().optional(),
  }),
});

export const productIdParamSchema = z.object({
  params: z.object({
    productId: z.string().min(1, 'Product ID is required'),
  }),
});
