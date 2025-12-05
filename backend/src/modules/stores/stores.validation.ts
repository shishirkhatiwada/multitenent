import { z } from 'zod';

export const createStoreSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(2, 'Store name must be at least 2 characters')
      .max(100, 'Store name must not exceed 100 characters'),
    subdomain: z
      .string()
      .min(3, 'Subdomain must be at least 3 characters')
      .max(50, 'Subdomain must not exceed 50 characters')
      .regex(
        /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/,
        'Subdomain must contain only lowercase letters, numbers, and hyphens'
      )
      .optional(),
  }),
});

export const updateStoreSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(2, 'Store name must be at least 2 characters')
      .max(100, 'Store name must not exceed 100 characters')
      .optional(),
    status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING']).optional(),
    themeId: z.string().cuid().optional(),
    customDomain: z
      .string()
      .regex(
        /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}$/,
        'Invalid domain format'
      )
      .optional(),
  }),
});

export const updateStoreSettingsSchema = z.object({
  body: z.object({
    heroImage: z.string().url().optional(),
    colors: z
      .object({
        primary: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format'),
        secondary: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format'),
        accent: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format'),
      })
      .optional(),
    customCSS: z.string().optional(),
    config: z.record(z.any()).optional(),
  }),
});

export const storeIdParamSchema = z.object({
  params: z.object({
    id: z.string().cuid('Invalid store ID format'),
  }),
});
