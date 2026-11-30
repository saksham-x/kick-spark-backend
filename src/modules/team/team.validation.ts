import { z } from 'zod';
import { paginationFields, sortOrderSchema } from '../../utils/pagination';
import { booleanQuery, optionalUrl, searchSchema } from '../../utils/validators';

const fields = {
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  designation: z.string().trim().min(2, 'Designation is required').max(100),
  bio: z.string().trim().max(2000),
  profileImage: optionalUrl,
  email: z.union([z.literal(''), z.string().trim().toLowerCase().email('Enter a valid email address').max(254)]),
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  order: z.coerce.number().int().min(0).max(10_000),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
};

export const createTeamMemberSchema = z.object({
  ...fields,
  bio: fields.bio.default(''),
  email: fields.email.default(''),
  order: fields.order.optional(),
  isFeatured: fields.isFeatured.default(false),
  isActive: fields.isActive.default(true),
});

export const updateTeamMemberSchema = z.object(fields).partial();

export const listTeamQuery = z.object({
  ...paginationFields,
  search: searchSchema,
  active: booleanQuery,
  featured: booleanQuery,
  sort: z.enum(['order', 'fullName', 'designation', 'createdAt', 'updatedAt']).default('order'),
  order: sortOrderSchema,
});

export type CreateTeamMemberInput = z.infer<typeof createTeamMemberSchema>;
export type UpdateTeamMemberInput = z.infer<typeof updateTeamMemberSchema>;
export type ListTeamQuery = z.infer<typeof listTeamQuery>;
