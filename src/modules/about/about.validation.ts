import { z } from 'zod';
import { optionalUrl, seoSchema } from '../../utils/validators';

export const updateAboutSchema = z
  .object({
    pageTitle: z.string().trim().min(1, 'Page title is required').max(120),
    subtitle: z.string().trim().max(240),
    description: z.string().trim().max(5000),
    mission: z.string().trim().max(1000),
    vision: z.string().trim().max(1000),
    coreValues: z
      .array(
        z.object({
          title: z.string().trim().min(1, 'Value title is required').max(80),
          description: z.string().trim().max(400).default(''),
        }),
      )
      .max(12),
    companyImage: optionalUrl,
    companyImageAlt: z.string().trim().max(200),
    homeIntro: z.string().trim().max(1500),
    seo: seoSchema,
  })
  .partial();

export type UpdateAboutInput = z.infer<typeof updateAboutSchema>;
