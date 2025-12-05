import { z } from 'zod';

export const createCollectionSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
    description: z.string().optional(),
  }),
});

export const updateCollectionSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(255, 'Name too long').optional(),
    description: z.string().optional(),
  }),
  params: z.object({
    id: z.string(),
  }),
});

export const getCollectionSchema = z.object({
  params: z.object({
    id: z.string(),
  }),
});

export const deleteCollectionSchema = z.object({
  params: z.object({
    id: z.string(),
  }),
});

export const addProductToCollectionSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Product ID is required'),
    position: z.number().int().min(0).optional(),
  }),
  params: z.object({
    id: z.string(),
  }),
});

export const removeProductFromCollectionSchema = z.object({
  params: z.object({
    id: z.string(),
    productId: z.string(),
  }),
});
