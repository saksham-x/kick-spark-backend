import { randomUUID } from 'node:crypto';
import path from 'node:path';
import type { FilterQuery } from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildMeta, paginate } from '../../utils/pagination';
import { escapeRegex, searchRegex } from '../../utils/regex';
import { AboutModel } from '../about/about.model';
import { BlogPostModel } from '../blog/blog.model';
import { ServiceModel } from '../services/service.model';
import { TeamMemberModel } from '../team/team.model';
import { inspectImage } from './imageInspector';
import { MediaModel, type Media } from './media.model';
import { getStorageProvider, getStorageProviderByName } from './storage';

export interface UploadInput {
  buffer: Buffer;
  originalName: string;
  alt?: string;
  uploadedBy?: string;
}

function cleanOriginalName(name: string): string {
  return path.basename(name).replace(/[^\w.\- ]+/g, '').slice(0, 255);
}

export async function uploadMedia(input: UploadInput) {
  const info = inspectImage(input.buffer);
  if (!info) {
    throw new AppError(415, 'Unsupported or corrupted image. Upload a JPEG, PNG or WebP file.', 'UNSUPPORTED_MEDIA_TYPE');
  }

  const storage = getStorageProvider();
  const filename = `${Date.now().toString(36)}-${randomUUID()}.${info.extension}`;
  const stored = await storage.save({ buffer: input.buffer, filename, mimeType: info.mimeType });

  try {
    const media = await MediaModel.create({
      filename,
      originalName: cleanOriginalName(input.originalName),
      mimeType: info.mimeType,
      size: input.buffer.length,
      width: info.width,
      height: info.height,
      alt: input.alt ?? '',
      provider: storage.name,
      storageKey: stored.key,
      url: stored.url,
      uploadedBy: input.uploadedBy,
    });
    return media.toObject();
  } catch (err) {
    await storage.delete(stored.key);
    throw err;
  }
}

export async function listMedia(query: { page: number; limit: number; search?: string }) {
  const filter: FilterQuery<Media> = {};
  if (query.search) {
    const rx = searchRegex(query.search);
    filter.$or = [{ originalName: rx }, { alt: rx }];
  }
  const { skip, limit } = paginate(query.page, query.limit);
  const [items, total] = await Promise.all([
    MediaModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    MediaModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function updateMediaAlt(id: string, alt: string) {
  const media = await MediaModel.findByIdAndUpdate(id, { $set: { alt } }, { new: true, runValidators: true }).lean();
  if (!media) throw AppError.notFound('Media not found');
  return media;
}

export interface MediaReference {
  type: 'service' | 'team' | 'blog' | 'about';
  id: string;
  title: string;
}

/** Finds every CMS record that still points at a media URL (image fields and rich-text bodies). */
export async function findMediaReferences(url: string): Promise<MediaReference[]> {
  const inText = { $regex: escapeRegex(url) };
  const [services, team, posts, about] = await Promise.all([
    ServiceModel.find({ $or: [{ featuredImage: url }, { fullDescription: inText }] }).select('title').lean(),
    TeamMemberModel.find({ profileImage: url }).select('fullName').lean(),
    BlogPostModel.find({ $or: [{ featuredImage: url }, { content: inText }] }).select('title').lean(),
    AboutModel.find({ companyImage: url }).select('pageTitle').lean(),
  ]);
  return [
    ...services.map((s) => ({ type: 'service' as const, id: String(s._id), title: s.title })),
    ...team.map((t) => ({ type: 'team' as const, id: String(t._id), title: t.fullName })),
    ...posts.map((p) => ({ type: 'blog' as const, id: String(p._id), title: p.title })),
    ...about.map((a) => ({ type: 'about' as const, id: String(a._id), title: a.pageTitle ?? 'About page' })),
  ];
}

export async function deleteMedia(id: string) {
  const media = await MediaModel.findById(id);
  if (!media) throw AppError.notFound('Media not found');

  const references = await findMediaReferences(media.url);
  if (references.length > 0) {
    throw AppError.conflict('This image is still in use. Remove it from the listed content before deleting it.', {
      references,
    });
  }

  await getStorageProviderByName(media.provider).delete(media.storageKey);
  await media.deleteOne();
}
