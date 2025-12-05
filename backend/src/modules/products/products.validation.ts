import { z } from 'zod';
import { ProductStatus } from '@prisma/client';

export const createProductSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
    description: z.string().optional(),
    status: z.nativeEnum(ProductStatus).optional(),
    categoryId: z.string().optional(),
  }),
});

export const updateProductSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
    description: z.string().optional(),
    status: z.nativeEnum(ProductStatus).optional(),
    categoryId: z.string().optional().nullable(),
  }),
  params: z.object({
    id: z.string(),
  }),
});

export const getProductSchema = z.object({
  params: z.object({
    id: z.string(),
  }),
});

export const deleteProductSchema = z.object({
  params: z.object({
    id: z.string(),
  }),
});

export const listProductsSchema = z.object({
  query: z.object({
    page: z.string().optional().transform(val => val ? parseInt(val, 10) : 1),
    limit: z.string().optional().transform(val => val ? parseInt(val, 10) : 20),
    status: z.string().optional().transform(val => val && val !== '' ? val as ProductStatus : undefined),
    categoryId: z.string().optional().transform(val => val && val !== '' ? val : undefined),
    search: z.string().optional(),
  }),
});

export const createVariantSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
    price: z.number().positive('Price must be positive'),
    compareAtPrice: z.number().positive().optional(),
    inventory: z.number().int().min(0, 'Inventory cannot be negative').optional(),
    options: z.record(z.string()).optional(),
  }),
  params: z.object({
    id: z.string(),
  }),
});

export const updateVariantSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
    price: z.number().positive('Price must be positive').optional(),
    compareAtPrice: z.number().positive().optional().nullable(),
    inventory: z.number().int().min(0, 'Inventory cannot be negative').optional(),
    options: z.record(z.string()).optional(),
  }),
  params: z.object({
    id: z.string(),
    variantId: z.string(),
  }),
});

export const deleteVariantSchema = z.object({
  params: z.object({
    id: z.string(),
    variantId: z.string(),
  }),
});
