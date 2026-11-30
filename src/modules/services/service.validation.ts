import { z } from 'zod';
import { paginationFields, sortOrderSchema } from '../../utils/pagination';
import { booleanQuery, optionalUrl, searchSchema, seoSchema, slugSchema, statusSchema, stringList } from '../../utils/validators';

/** Icon keys understood by both the admin picker and the public website. */
export const SERVICE_ICONS = [
  'code', 'globe', 'smartphone', 'palette', 'cloud', 'cpu', 'bot', 'lightbulb', 'wrench', 'shield',
  'database', 'layers', 'rocket', 'bar-chart', 'settings', 'zap',
] as const;

const serviceBody = z.object({
  title: z.string().trim().min(2, 'Title is required').max(120),
  slug: slugSchema.optional().or(z.literal('').transform(() => undefined)),
  shortDescription: z.string().trim().min(10, 'Short description must be at least 10 characters').max(300),
  fullDescription: z.string().max(100_000).default(''),
  icon: z.enum(SERVICE_ICONS).default('code'),
  featuredImage: optionalUrl,
  features: stringList(20).default([]),
  benefits: stringList(20).default([]),
  order: z.coerce.number().int().min(0).max(10_000).optional(),
  isFeatured: z.boolean().default(false),
  status: statusSchema.default('draft'),
  seo: seoSchema.optional(),
});

export const createServiceSchema = serviceBody;

// Updates must not inject defaults for omitted fields.
export const updateServiceSchema = z.object({
  title: serviceBody.shape.title,
  slug: serviceBody.shape.slug,
  shortDescription: serviceBody.shape.shortDescription,
  fullDescription: z.string().max(100_000),
  icon: z.enum(SERVICE_ICONS),
  featuredImage: optionalUrl,
  features: stringList(20),
  benefits: stringList(20),
  order: z.coerce.number().int().min(0).max(10_000),
  isFeatured: z.boolean(),
  status: statusSchema,
  seo: seoSchema,
}).partial();

export const listServicesQuery = z.object({
  ...paginationFields,
  search: searchSchema,
  status: statusSchema.optional(),
  featured: booleanQuery,
  sort: z.enum(['order', 'title', 'status', 'createdAt', 'updatedAt']).default('order'),
  order: sortOrderSchema,
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type ListServicesQuery = z.infer<typeof listServicesQuery>;
