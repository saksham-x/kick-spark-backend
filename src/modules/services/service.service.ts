import type { FilterQuery } from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildMeta, buildSort, paginate } from '../../utils/pagination';
import { searchRegex } from '../../utils/regex';
import { reorderDocuments } from '../../utils/reorder';
import { sanitizeRichText } from '../../utils/sanitize';
import { resolveSlug } from '../../utils/slug';
import { ServiceModel, type Service } from './service.model';
import type { CreateServiceInput, ListServicesQuery, UpdateServiceInput } from './service.validation';

export async function listServices(query: ListServicesQuery) {
  const filter: FilterQuery<Service> = {};
  if (query.status) filter.status = query.status;
  if (query.featured !== undefined) filter.isFeatured = query.featured;
  if (query.search) {
    const rx = searchRegex(query.search);
    filter.$or = [{ title: rx }, { shortDescription: rx }, { slug: rx }];
  }

  const { skip, limit } = paginate(query.page, query.limit);
  const [items, total] = await Promise.all([
    ServiceModel.find(filter).select('-fullDescription').sort(buildSort(query.sort, query.order)).skip(skip).limit(limit).lean(),
    ServiceModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function getServiceById(id: string) {
  const service = await ServiceModel.findById(id).lean();
  if (!service) throw AppError.notFound('Service not found');
  return service;
}

export async function createService(input: CreateServiceInput) {
  const slug = await resolveSlug(ServiceModel, { requestedSlug: input.slug, title: input.title });
  const order = input.order ?? (await ServiceModel.countDocuments());
  const service = await ServiceModel.create({
    ...input,
    slug,
    order,
    fullDescription: sanitizeRichText(input.fullDescription),
  });
  return service.toObject();
}

export async function updateService(id: string, input: UpdateServiceInput) {
  const service = await ServiceModel.findById(id);
  if (!service) throw AppError.notFound('Service not found');

  const slug = await resolveSlug(ServiceModel, { requestedSlug: input.slug, currentSlug: service.slug, excludeId: id });
  const { slug: _ignored, ...rest } = input;
  service.set({
    ...rest,
    ...(slug ? { slug } : {}),
    ...(input.fullDescription !== undefined ? { fullDescription: sanitizeRichText(input.fullDescription) } : {}),
  });
  await service.save();
  return service.toObject();
}

export async function deleteService(id: string) {
  const deleted = await ServiceModel.findByIdAndDelete(id);
  if (!deleted) throw AppError.notFound('Service not found');
}

export async function reorderServices(ids: string[]) {
  await reorderDocuments(ServiceModel, ids);
}

// ---- Public ----

const PUBLIC_LIST_FIELDS = 'title slug shortDescription icon featuredImage features order isFeatured updatedAt';

export async function listPublishedServices() {
  return ServiceModel.find({ status: 'published' }).select(PUBLIC_LIST_FIELDS).sort({ order: 1, _id: 1 }).lean();
}

export async function listFeaturedServices(limit = 6) {
  const featured = await ServiceModel.find({ status: 'published', isFeatured: true })
    .select(PUBLIC_LIST_FIELDS)
    .sort({ order: 1, _id: 1 })
    .limit(limit)
    .lean();
  if (featured.length > 0) return featured;
  return ServiceModel.find({ status: 'published' }).select(PUBLIC_LIST_FIELDS).sort({ order: 1, _id: 1 }).limit(limit).lean();
}

export async function getPublishedServiceBySlug(slug: string) {
  const service = await ServiceModel.findOne({ slug, status: 'published' }).select('-status').lean();
  if (!service) throw AppError.notFound('Service not found');

  const others = await ServiceModel.find({ status: 'published', _id: { $ne: service._id } })
    .select('title slug shortDescription icon')
    .sort({ order: 1 })
    .limit(3)
    .lean();
  return { ...service, related: others };
}
