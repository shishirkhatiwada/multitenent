import { z } from 'zod';

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
    description: z.string().optional(),
    parentId: z.string().optional(),
  }),
});

export const updateCategorySchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(255, 'Name too long').optional(),
    description: z.string().optional(),
    parentId: z.string().optional().nullable(),
  }),
  params: z.object({
    id: z.string(),
  }),
});

export const getCategorySchema = z.object({
  params: z.object({
    id: z.string(),
  }),
});

export const deleteCategorySchema = z.object({
  params: z.object({
    id: z.string(),
  }),
});
