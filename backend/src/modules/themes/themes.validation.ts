import { z } from 'zod';

export const applyThemeSchema = z.object({
  body: z.object({
    themeId: z.string().min(1, 'Theme ID is required')
  })
});

export const updateThemeSettingsSchema = z.object({
  body: z.object({
    heroImage: z.string().url().optional(),
    colors: z.record(z.string()).optional(),
    customCSS: z.string().optional(),
    config: z.record(z.any()).optional()
  }).refine(
    (data) => Object.keys(data).length > 0,
    { message: 'At least one field must be provided for update' }
  )
});

export const updateHeroImageSchema = z.object({
  body: z.object({
    heroImage: z.string().url('Hero image must be a valid URL')
  })
});

export const updateColorsSchema = z.object({
  body: z.object({
    colors: z.record(z.string()).refine(
      (colors) => Object.keys(colors).length > 0,
      { message: 'At least one color must be provided' }
    )
  })
});

export const updateCustomCSSSchema = z.object({
  body: z.object({
    customCSS: z.string().min(1, 'Custom CSS cannot be empty')
  })
});
