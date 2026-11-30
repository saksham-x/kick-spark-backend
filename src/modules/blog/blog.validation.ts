import { z } from 'zod';
import { paginationFields, sortOrderSchema } from '../../utils/pagination';
import { booleanQuery, objectIdSchema, optionalUrl, searchSchema, seoSchema, slugSchema, statusSchema } from '../../utils/validators';

const optionalSlug = slugSchema.optional().or(z.literal('').transform(() => undefined));

const tagsSchema = z
  .array(z.string().trim().toLowerCase().min(1).max(40))
  .max(15)
  .transform((tags) => [...new Set(tags)]);

const fields = {
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  slug: optionalSlug,
  excerpt: z.string().trim().min(10, 'Excerpt must be at least 10 characters').max(400),
  content: z.string().max(500_000),
  featuredImage: optionalUrl,
  authorName: z.string().trim().min(2, 'Author name is required').max(100),
  category: z.union([objectIdSchema, z.literal('').transform(() => null), z.null()]),
  tags: tagsSchema,
  status: statusSchema,
  isFeatured: z.boolean(),
  publishedAt: z.coerce.date().nullable(),
  seo: seoSchema,
};

export const createPostSchema = z.object({
  ...fields,
  content: fields.content.default(''),
  category: fields.category.optional().default(null),
  tags: tagsSchema.default([]),
  status: statusSchema.default('draft'),
  isFeatured: fields.isFeatured.default(false),
  publishedAt: fields.publishedAt.optional(),
  seo: seoSchema.optional(),
});

export const updatePostSchema = z.object(fields).partial();

export const postStatusSchema = z.object({ status: statusSchema });

export const listPostsQuery = z.object({
  ...paginationFields,
  search: searchSchema,
  status: statusSchema.optional(),
  category: objectIdSchema.optional(),
  featured: booleanQuery,
  sort: z.enum(['title', 'status', 'publishedAt', 'createdAt', 'updatedAt']).default('updatedAt'),
  order: sortOrderSchema.default('desc'),
});

export const publicPostsQuery = z.object({
  ...paginationFields,
  limit: paginationFields.limit.default(9),
  search: searchSchema,
  category: z.string().trim().max(100).regex(/^[a-z0-9-]*$/).optional(),
  tag: z.string().trim().toLowerCase().max(40).optional(),
  featured: booleanQuery,
});

const categoryFields = {
  name: z.string().trim().min(2, 'Name is required').max(60),
  slug: optionalSlug,
  description: z.string().trim().max(300),
};
export const createCategorySchema = z.object({ ...categoryFields, description: categoryFields.description.default('') });
export const updateCategorySchema = z.object(categoryFields).partial();

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuery>;
export type PublicPostsQuery = z.infer<typeof publicPostsQuery>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
