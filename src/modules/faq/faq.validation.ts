import { z } from 'zod';
import { paginationFields, sortOrderSchema } from '../../utils/pagination';
import { booleanQuery, searchSchema } from '../../utils/validators';

const fields = {
  question: z.string().trim().min(5, 'Question must be at least 5 characters').max(300),
  answer: z.string().trim().min(2, 'Answer is required').max(3000),
  category: z.string().trim().min(1, 'Category is required').max(60),
  order: z.coerce.number().int().min(0).max(10_000),
  isActive: z.boolean(),
};

export const createFaqSchema = z.object({
  ...fields,
  category: fields.category.default('General'),
  order: fields.order.optional(),
  isActive: fields.isActive.default(true),
});

export const updateFaqSchema = z.object(fields).partial();

export const listFaqsQuery = z.object({
  ...paginationFields,
  limit: paginationFields.limit.default(20),
  search: searchSchema,
  category: z.string().trim().max(60).optional(),
  active: booleanQuery,
  sort: z.enum(['order', 'question', 'category', 'createdAt', 'updatedAt']).default('order'),
  order: sortOrderSchema,
});

export const publicFaqsQuery = z.object({
  category: z.string().trim().max(60).optional(),
});

export type CreateFaqInput = z.infer<typeof createFaqSchema>;
export type UpdateFaqInput = z.infer<typeof updateFaqSchema>;
export type ListFaqsQuery = z.infer<typeof listFaqsQuery>;
