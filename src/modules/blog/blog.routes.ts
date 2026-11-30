import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { idParamsSchema, slugParamsSchema } from '../../utils/validators';
import * as controller from './blog.controller';
import {
  createCategorySchema,
  createPostSchema,
  listPostsQuery,
  postStatusSchema,
  publicPostsQuery,
  updateCategorySchema,
  updatePostSchema,
} from './blog.validation';

export const blogPublicRouter = Router();
blogPublicRouter.get('/', validate({ query: publicPostsQuery }), controller.listPublic);
blogPublicRouter.get('/:slug', validate({ params: slugParamsSchema }), controller.getPublic);

export const blogCategoriesPublicRouter = Router();
blogCategoriesPublicRouter.get('/', controller.listPublicCategories);

export const blogAdminRouter = Router();
blogAdminRouter.get('/', validate({ query: listPostsQuery }), controller.list);
blogAdminRouter.post('/', validate({ body: createPostSchema }), controller.create);
blogAdminRouter.get('/:id', validate({ params: idParamsSchema }), controller.getOne);
blogAdminRouter.patch('/:id', validate({ params: idParamsSchema, body: updatePostSchema }), controller.update);
blogAdminRouter.patch('/:id/status', validate({ params: idParamsSchema, body: postStatusSchema }), controller.setStatus);
blogAdminRouter.delete('/:id', validate({ params: idParamsSchema }), controller.remove);

export const blogCategoriesAdminRouter = Router();
blogCategoriesAdminRouter.get('/', controller.listCategories);
blogCategoriesAdminRouter.post('/', validate({ body: createCategorySchema }), controller.createCategory);
blogCategoriesAdminRouter.patch('/:id', validate({ params: idParamsSchema, body: updateCategorySchema }), controller.updateCategory);
blogCategoriesAdminRouter.delete('/:id', validate({ params: idParamsSchema }), controller.deleteCategory);
