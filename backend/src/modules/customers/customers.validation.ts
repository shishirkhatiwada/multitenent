import { z } from 'zod';

export const createCustomerSchema = z.object({
  body: z.object({
    userId: z.string().optional(),
    email: z.string().email('Invalid email address'),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    phone: z.string().optional(),
    tags: z.array(z.string()).optional(),
    notes: z.string().optional(),
  }),
});

export const updateCustomerSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address').optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    phone: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export const addCustomerTagSchema = z.object({
  body: z.object({
    tag: z.string().min(1, 'Tag is required'),
  }),
});

export const addCustomerNoteSchema = z.object({
  body: z.object({
    note: z.string().min(1, 'Note is required'),
  }),
});

export const customerFiltersSchema = z.object({
  query: z.object({
    search: z.string().optional(),
    tags: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});
