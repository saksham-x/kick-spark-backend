import { z } from 'zod';
import { paginationFields, sortOrderSchema } from '../../utils/pagination';
import { optionalUrl, searchSchema } from '../../utils/validators';

const phone = z
  .string()
  .trim()
  .max(30)
  .refine((v) => v === '' || /^[+()\d\s.-]{6,30}$/.test(v), 'Enter a valid phone number');

export const updateContactSettingsSchema = z
  .object({
    email: z.union([z.literal(''), z.string().trim().toLowerCase().email('Enter a valid email address').max(254)]),
    phone,
    alternativePhone: phone,
    address: z.string().trim().max(500),
    businessHours: z.string().trim().max(300),
    googleMapsUrl: optionalUrl,
    facebookUrl: optionalUrl,
    instagramUrl: optionalUrl,
    linkedinUrl: optionalUrl,
    githubUrl: optionalUrl,
    whatsappNumber: phone,
  })
  .partial();

export const createEnquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(254),
  phone: phone.optional().default(''),
  companyName: z.string().trim().max(120).optional().default(''),
  interestedService: z.string().trim().max(120).optional().default(''),
  subject: z.string().trim().min(3, 'Please enter a subject').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000),
  // Honeypot: real users never see or fill this field.
  website: z.string().max(500).optional(),
});

export const enquiryStatusFilter = z.enum(['all', 'unread', 'read', 'replied', 'archived']).default('all');

export const listEnquiriesQuery = z.object({
  ...paginationFields,
  search: searchSchema,
  status: enquiryStatusFilter,
  sort: z.enum(['createdAt', 'fullName', 'subject']).default('createdAt'),
  order: sortOrderSchema.default('desc'),
});

export const updateEnquirySchema = z
  .object({
    isRead: z.boolean(),
    isReplied: z.boolean(),
    isArchived: z.boolean(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field to update');

export type UpdateContactSettingsInput = z.infer<typeof updateContactSettingsSchema>;
export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;
export type ListEnquiriesQuery = z.infer<typeof listEnquiriesQuery>;
export type UpdateEnquiryInput = z.infer<typeof updateEnquirySchema>;
