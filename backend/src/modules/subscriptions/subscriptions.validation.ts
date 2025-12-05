import { z } from 'zod';

export const subscribeSchema = z.object({
  body: z.object({
    tier: z.enum(['BASIC', 'PRO'], {
      errorMap: () => ({ message: 'Invalid subscription tier. Must be BASIC or PRO' })
    }),
    email: z.string().email('Valid email is required')
  })
});

export const upgradeSchema = z.object({
  body: z.object({
    newTier: z.enum(['BASIC', 'PRO'], {
      errorMap: () => ({ message: 'Invalid subscription tier. Must be BASIC or PRO' })
    })
  })
});

export type SubscribeInput = z.infer<typeof subscribeSchema>['body'];
export type UpgradeInput = z.infer<typeof upgradeSchema>['body'];
