import { z } from 'zod';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID');
export const idParamsSchema = z.object({ id: objectIdSchema });
export const slugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Invalid slug'),
});

export const slugSchema = z
  .string()
  .trim()
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers and hyphens');

export const statusSchema = z.enum(['draft', 'published']);

export const booleanQuery = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .optional();

/** Optional URL that also accepts an empty string (meaning "cleared"). */
export const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Must be a valid http(s) URL')
  .optional();

export const seoSchema = z.object({
  title: z.string().trim().max(70, 'SEO title should be 70 characters or fewer').optional().default(''),
  description: z
    .string()
    .trim()
    .max(170, 'SEO description should be 170 characters or fewer')
    .optional()
    .default(''),
});

export const stringList = (maxItems = 30, maxLength = 200) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);

export const reorderSchema = z.object({
  ids: z.array(objectIdSchema).min(1).max(500),
});

export const searchSchema = z.string().trim().max(100).optional();
