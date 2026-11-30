import type { FilterQuery } from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildMeta, buildSort, paginate } from '../../utils/pagination';
import { searchRegex } from '../../utils/regex';
import { reorderDocuments } from '../../utils/reorder';
import { FaqModel, type Faq } from './faq.model';
import type { CreateFaqInput, ListFaqsQuery, UpdateFaqInput } from './faq.validation';

export async function listFaqs(query: ListFaqsQuery) {
  const filter: FilterQuery<Faq> = {};
  if (query.active !== undefined) filter.isActive = query.active;
  if (query.category) filter.category = query.category;
  if (query.search) {
    const rx = searchRegex(query.search);
    filter.$or = [{ question: rx }, { answer: rx }];
  }
  const { skip, limit } = paginate(query.page, query.limit);
  const [items, total] = await Promise.all([
    FaqModel.find(filter).sort(buildSort(query.sort, query.order)).skip(skip).limit(limit).lean(),
    FaqModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function listFaqCategories(activeOnly = false): Promise<string[]> {
  const categories = await FaqModel.distinct('category', activeOnly ? { isActive: true } : {});
  return categories.filter(Boolean).sort((a, b) => a.localeCompare(b));
}

export async function getFaq(id: string) {
  const faq = await FaqModel.findById(id).lean();
  if (!faq) throw AppError.notFound('FAQ not found');
  return faq;
}

export async function createFaq(input: CreateFaqInput) {
  const order = input.order ?? (await FaqModel.countDocuments());
  return (await FaqModel.create({ ...input, order })).toObject();
}

export async function updateFaq(id: string, input: UpdateFaqInput) {
  const faq = await FaqModel.findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true }).lean();
  if (!faq) throw AppError.notFound('FAQ not found');
  return faq;
}

export async function deleteFaq(id: string) {
  const deleted = await FaqModel.findByIdAndDelete(id);
  if (!deleted) throw AppError.notFound('FAQ not found');
}

export async function reorderFaqs(ids: string[]) {
  await reorderDocuments(FaqModel, ids);
}

export async function listActiveFaqs(category?: string, limit?: number) {
  const query = FaqModel.find({ isActive: true, ...(category ? { category } : {}) })
    .select('question answer category order')
    .sort({ order: 1, _id: 1 });
  if (limit) query.limit(limit);
  return query.lean();
}
