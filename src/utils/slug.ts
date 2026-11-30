import type { Model } from 'mongoose';
import { AppError } from './AppError';

export function slugify(input: string): string {
  const slug = input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
    .replace(/-+$/g, '');
  return slug || 'item';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SluggedModel = Model<any>;

function exclusion(excludeId?: string) {
  return excludeId ? { _id: { $ne: excludeId } } : {};
}

/** Generates a slug from `source`, appending -2, -3 … until it is unique. */
export async function generateUniqueSlug(model: SluggedModel, source: string, excludeId?: string): Promise<string> {
  const base = slugify(source);
  let candidate = base;
  let counter = 2;
  while (await model.exists({ slug: candidate, ...exclusion(excludeId) })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

/** Ensures an explicitly requested slug is not already in use. */
export async function assertSlugAvailable(model: SluggedModel, slug: string, excludeId?: string): Promise<string> {
  const normalized = slugify(slug);
  if (await model.exists({ slug: normalized, ...exclusion(excludeId) })) {
    throw AppError.conflict(`The slug "${normalized}" is already in use`, { field: 'slug' });
  }
  return normalized;
}

/**
 * Resolves the slug for a create/update:
 * - an explicit slug must be unique (409 otherwise)
 * - without one, a unique slug is generated from the title on create
 * - on update without a slug, the current slug is kept (stable URLs)
 */
export async function resolveSlug(
  model: SluggedModel,
  options: { requestedSlug?: string; title?: string; currentSlug?: string; excludeId?: string },
): Promise<string | undefined> {
  const { requestedSlug, title, currentSlug, excludeId } = options;
  if (requestedSlug) {
    const normalized = slugify(requestedSlug);
    if (normalized === currentSlug) return currentSlug;
    return assertSlugAvailable(model, normalized, excludeId);
  }
  if (!currentSlug && title) return generateUniqueSlug(model, title, excludeId);
  return currentSlug;
}
