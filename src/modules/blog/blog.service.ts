import type { FilterQuery } from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildMeta, buildSort, paginate } from '../../utils/pagination';
import { searchRegex } from '../../utils/regex';
import { estimateReadingTime, sanitizeRichText } from '../../utils/sanitize';
import { resolveSlug } from '../../utils/slug';
import { BlogCategoryModel, BlogPostModel, type BlogPost } from './blog.model';
import type {
  CreateCategoryInput,
  CreatePostInput,
  ListPostsQuery,
  PublicPostsQuery,
  UpdateCategoryInput,
  UpdatePostInput,
} from './blog.validation';

const CATEGORY_FIELDS = 'name slug';

async function assertCategoryExists(categoryId: string | null | undefined) {
  if (categoryId && !(await BlogCategoryModel.exists({ _id: categoryId }))) {
    throw new AppError(400, 'Selected category does not exist', 'VALIDATION_ERROR', [
      { path: 'category', message: 'Selected category does not exist' },
    ]);
  }
}

/** Publishing sets publishedAt once; unpublishing keeps it so re-publishing preserves the original date. */
function resolvePublishedAt(status: string, requested: Date | null | undefined, current: Date | null | undefined) {
  if (requested !== undefined && requested !== null) return requested;
  if (status === 'published') return current ?? new Date();
  return current ?? null;
}

// ---------- Admin: posts ----------

export async function listPosts(query: ListPostsQuery) {
  const filter: FilterQuery<BlogPost> = {};
  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.featured !== undefined) filter.isFeatured = query.featured;
  if (query.search) {
    const rx = searchRegex(query.search);
    filter.$or = [{ title: rx }, { excerpt: rx }, { tags: rx }, { authorName: rx }];
  }
  const { skip, limit } = paginate(query.page, query.limit);
  const [items, total] = await Promise.all([
    BlogPostModel.find(filter)
      .select('-content')
      .populate('category', CATEGORY_FIELDS)
      .sort(buildSort(query.sort, query.order))
      .skip(skip)
      .limit(limit)
      .lean(),
    BlogPostModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function getPost(id: string) {
  const post = await BlogPostModel.findById(id).populate('category', CATEGORY_FIELDS).lean();
  if (!post) throw AppError.notFound('Blog post not found');
  return post;
}

export async function createPost(input: CreatePostInput) {
  await assertCategoryExists(input.category);
  const slug = await resolveSlug(BlogPostModel, { requestedSlug: input.slug, title: input.title });
  const content = sanitizeRichText(input.content);
  const post = await BlogPostModel.create({
    ...input,
    slug,
    content,
    readingTime: estimateReadingTime(content),
    publishedAt: resolvePublishedAt(input.status, input.publishedAt, null),
  });
  return getPost(post.id);
}

export async function updatePost(id: string, input: UpdatePostInput) {
  const post = await BlogPostModel.findById(id);
  if (!post) throw AppError.notFound('Blog post not found');
  if (input.category !== undefined) await assertCategoryExists(input.category);

  const slug = await resolveSlug(BlogPostModel, { requestedSlug: input.slug, currentSlug: post.slug, excludeId: id });
  const { slug: _slug, content: rawContent, publishedAt, ...rest } = input;

  post.set(rest);
  if (slug) post.slug = slug;
  if (rawContent !== undefined) {
    post.content = sanitizeRichText(rawContent);
    post.readingTime = estimateReadingTime(post.content);
  }
  post.publishedAt = resolvePublishedAt(post.status, publishedAt, post.publishedAt);
  await post.save();
  return getPost(id);
}

export async function setPostStatus(id: string, status: 'draft' | 'published') {
  return updatePost(id, { status });
}

export async function deletePost(id: string) {
  const deleted = await BlogPostModel.findByIdAndDelete(id);
  if (!deleted) throw AppError.notFound('Blog post not found');
}

// ---------- Admin: categories ----------

export async function listCategories() {
  const [categories, counts] = await Promise.all([
    BlogCategoryModel.find().sort({ name: 1 }).lean(),
    BlogPostModel.aggregate<{ _id: unknown; count: number }>([
      { $match: { category: { $ne: null } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  return categories.map((c) => ({ ...c, postCount: countMap.get(String(c._id)) ?? 0 }));
}

export async function createCategory(input: CreateCategoryInput) {
  const slug = await resolveSlug(BlogCategoryModel, { requestedSlug: input.slug, title: input.name });
  return (await BlogCategoryModel.create({ ...input, slug })).toObject();
}

export async function updateCategory(id: string, input: UpdateCategoryInput) {
  const category = await BlogCategoryModel.findById(id);
  if (!category) throw AppError.notFound('Category not found');
  const slug = await resolveSlug(BlogCategoryModel, { requestedSlug: input.slug, currentSlug: category.slug, excludeId: id });
  const { slug: _slug, ...rest } = input;
  category.set({ ...rest, ...(slug ? { slug } : {}) });
  await category.save();
  return category.toObject();
}

export async function deleteCategory(id: string) {
  const inUse = await BlogPostModel.countDocuments({ category: id });
  if (inUse > 0) {
    throw AppError.conflict(`This category is used by ${inUse} post(s). Reassign them before deleting it.`, { postCount: inUse });
  }
  const deleted = await BlogCategoryModel.findByIdAndDelete(id);
  if (!deleted) throw AppError.notFound('Category not found');
}

// ---------- Public ----------

function publishedFilter(): FilterQuery<BlogPost> {
  return { status: 'published', publishedAt: { $ne: null, $lte: new Date() } };
}

const PUBLIC_LIST_FIELDS = 'title slug excerpt featuredImage authorName category tags isFeatured publishedAt readingTime';

export async function listPublishedPosts(query: PublicPostsQuery) {
  const filter = publishedFilter();
  if (query.category) {
    const category = await BlogCategoryModel.findOne({ slug: query.category }).select('_id').lean();
    if (!category) return { items: [], meta: buildMeta(query.page, query.limit, 0) };
    filter.category = category._id;
  }
  if (query.tag) filter.tags = query.tag;
  if (query.featured !== undefined) filter.isFeatured = query.featured;
  if (query.search) {
    const rx = searchRegex(query.search);
    filter.$or = [{ title: rx }, { excerpt: rx }, { tags: rx }];
  }

  const { skip, limit } = paginate(query.page, query.limit);
  const [items, total] = await Promise.all([
    BlogPostModel.find(filter)
      .select(PUBLIC_LIST_FIELDS)
      .populate('category', CATEGORY_FIELDS)
      .sort({ publishedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    BlogPostModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function listLatestPosts(limit = 3) {
  return BlogPostModel.find(publishedFilter())
    .select(PUBLIC_LIST_FIELDS)
    .populate('category', CATEGORY_FIELDS)
    .sort({ isFeatured: -1, publishedAt: -1 })
    .limit(limit)
    .lean();
}

export async function getPublishedPostBySlug(slug: string) {
  const post = await BlogPostModel.findOne({ slug, ...publishedFilter() })
    .select('-status')
    .populate('category', CATEGORY_FIELDS)
    .lean();
  if (!post) throw AppError.notFound('Blog post not found');

  const relatedOr: FilterQuery<BlogPost>[] = [];
  if (post.category) relatedOr.push({ category: (post.category as { _id: unknown })._id });
  if (post.tags.length > 0) relatedOr.push({ tags: { $in: post.tags } });

  let related = relatedOr.length
    ? await BlogPostModel.find({ ...publishedFilter(), _id: { $ne: post._id }, $or: relatedOr })
        .select(PUBLIC_LIST_FIELDS)
        .populate('category', CATEGORY_FIELDS)
        .sort({ publishedAt: -1 })
        .limit(3)
        .lean()
    : [];

  if (related.length < 3) {
    const filler = await BlogPostModel.find({ ...publishedFilter(), _id: { $nin: [post._id, ...related.map((r) => r._id)] } })
      .select(PUBLIC_LIST_FIELDS)
      .populate('category', CATEGORY_FIELDS)
      .sort({ publishedAt: -1 })
      .limit(3 - related.length)
      .lean();
    related = [...related, ...filler];
  }

  return { ...post, related };
}

/** Categories that contain at least one published post. */
export async function listPublicCategories() {
  const counts = await BlogPostModel.aggregate<{ _id: unknown; count: number }>([
    { $match: { ...publishedFilter(), category: { $ne: null } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const categories = await BlogCategoryModel.find({ _id: { $in: counts.map((c) => c._id) } })
    .select('name slug description')
    .sort({ name: 1 })
    .lean();
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  return categories.map((c) => ({ ...c, postCount: countMap.get(String(c._id)) ?? 0 }));
}

export async function listSitemapPosts() {
  return BlogPostModel.find(publishedFilter()).select('slug updatedAt publishedAt').sort({ publishedAt: -1 }).lean();
}
