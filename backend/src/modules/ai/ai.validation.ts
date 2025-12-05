import { z } from 'zod';

export const generateDescriptionSchema = z.object({
  body: z.object({
    productTitle: z.string().min(1, 'Product title is required').max(200),
    category: z.string().optional(),
    features: z.array(z.string()).optional(),
  }),
});

export const generateSEOTitleSchema = z.object({
  body: z.object({
    productTitle: z.string().min(1, 'Product title is required').max(200),
    category: z.string().optional(),
    keywords: z.array(z.string()).optional(),
  }),
});

export const suggestCategorySchema = z.object({
  body: z.object({
    productTitle: z.string().min(1, 'Product title is required').max(200),
    productDescription: z.string().optional(),
  }),
});

export const chatbotMessageSchema = z.object({
  body: z.object({
    message: z.string().min(1, 'Message is required').max(2000),
    sessionId: z.string().min(1, 'Session ID is required'),
    customerId: z.string().optional(),
  }),
});

export const chatbotHistorySchema = z.object({
  params: z.object({
    sessionId: z.string().min(1, 'Session ID is required'),
  }),
});
