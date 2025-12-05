import { z } from 'zod';
import { StoreStatus, SubscriptionTier } from '@prisma/client';

export const suspendStoreSchema = z.object({
  body: z.object({
    reason: z.string().optional(),
  }),
});

export const activateStoreSchema = z.object({
  body: z.object({
    reason: z.string().optional(),
  }),
});

export const deleteStoreSchema = z.object({
  body: z.object({
    reason: z.string().optional(),
  }),
});

export const approveDomainSchema = z.object({
  body: z.object({
    customDomain: z
      .string()
      .min(3, 'Domain must be at least 3 characters')
      .regex(
        /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/,
        'Invalid domain format'
      ),
  }),
});

export const getStoresQuerySchema = z.object({
  query: z.object({
    status: z.nativeEnum(StoreStatus).optional(),
    tier: z.nativeEnum(SubscriptionTier).optional(),
    search: z.string().optional(),
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
  }),
});

export const getLogsQuerySchema = z.object({
  query: z.object({
    type: z.enum(['activity', 'admin', 'error']).optional(),
    storeId: z.string().optional(),
    userId: z.string().optional(),
    action: z.string().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
  }),
});

export const paginationQuerySchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
  }),
});
