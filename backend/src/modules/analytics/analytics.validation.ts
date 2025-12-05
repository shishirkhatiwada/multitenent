import { z } from 'zod';

export const analyticsDateRangeSchema = z.object({
  query: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }).optional(),
});

export const revenueQuerySchema = z.object({
  query: z.object({
    startDate: z.string(),
    endDate: z.string(),
    interval: z.enum(['day', 'week', 'month']).optional().default('day'),
  }),
});

export const trendingProductsSchema = z.object({
  query: z.object({
    limit: z.string().regex(/^\d+$/).transform(Number).optional().default('10'),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }).optional(),
});

export const trackEventSchema = z.object({
  body: z.object({
    eventType: z.enum(['page_view', 'product_view', 'add_to_cart', 'purchase', 'search']),
    sessionId: z.string().min(1),
    customerId: z.string().optional(),
    metadata: z.object({
      productId: z.string().optional(),
      category: z.string().optional(),
      searchQuery: z.string().optional(),
      revenue: z.number().optional(),
    }).passthrough().optional(),
  }),
});
