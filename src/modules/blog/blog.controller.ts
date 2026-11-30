import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import * as blog from './blog.service';
import type {
  CreateCategoryInput,
  CreatePostInput,
  ListPostsQuery,
  PublicPostsQuery,
  UpdateCategoryInput,
  UpdatePostInput,
} from './blog.validation';

const id = (req: Request) => req.params.id as string;

export async function list(req: Request, res: Response) {
  const { items, meta } = await blog.listPosts(req.query as unknown as ListPostsQuery);
  sendSuccess(res, items, { meta });
}

export async function getOne(req: Request, res: Response) {
  sendSuccess(res, await blog.getPost(id(req)));
}

export async function create(req: Request, res: Response) {
  sendSuccess(res, await blog.createPost(req.body as CreatePostInput), { status: 201, message: 'Blog post created' });
}

export async function update(req: Request, res: Response) {
  sendSuccess(res, await blog.updatePost(id(req), req.body as UpdatePostInput), { message: 'Blog post updated' });
}

export async function setStatus(req: Request, res: Response) {
  const { status } = req.body as { status: 'draft' | 'published' };
  const post = await blog.setPostStatus(id(req), status);
  sendSuccess(res, post, { message: status === 'published' ? 'Blog post published' : 'Blog post moved to drafts' });
}

export async function remove(req: Request, res: Response) {
  await blog.deletePost(id(req));
  sendSuccess(res, null, { message: 'Blog post deleted' });
}

export async function listCategories(_req: Request, res: Response) {
  sendSuccess(res, await blog.listCategories());
}

export async function createCategory(req: Request, res: Response) {
  sendSuccess(res, await blog.createCategory(req.body as CreateCategoryInput), { status: 201, message: 'Category created' });
}

export async function updateCategory(req: Request, res: Response) {
  sendSuccess(res, await blog.updateCategory(id(req), req.body as UpdateCategoryInput), { message: 'Category updated' });
}

export async function deleteCategory(req: Request, res: Response) {
  await blog.deleteCategory(id(req));
  sendSuccess(res, null, { message: 'Category deleted' });
}

export async function listPublic(req: Request, res: Response) {
  const { items, meta } = await blog.listPublishedPosts(req.query as unknown as PublicPostsQuery);
  sendSuccess(res, items, { meta });
}

export async function getPublic(req: Request, res: Response) {
  sendSuccess(res, await blog.getPublishedPostBySlug(req.params.slug as string));
}

export async function listPublicCategories(_req: Request, res: Response) {
  sendSuccess(res, await blog.listPublicCategories());
}
