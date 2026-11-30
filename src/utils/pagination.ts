import { z } from 'zod';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const paginationFields = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
};

export const sortOrderSchema = z.enum(['asc', 'desc']).default('asc');

export function paginate(page: number, limit: number) {
  return { skip: (page - 1) * limit, limit };
}

export function buildMeta(page: number, limit: number, total: number): PaginationMeta {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

/** Builds a Mongo sort object from an allow-listed field, with _id as a stable tiebreaker. */
export function buildSort(field: string, order: 'asc' | 'desc'): Record<string, 1 | -1> {
  const direction = order === 'asc' ? 1 : -1;
  return field === '_id' ? { _id: direction } : { [field]: direction, _id: direction };
}
