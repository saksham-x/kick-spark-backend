import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { sendSuccess } from '../../utils/apiResponse';
import { idParamsSchema, reorderSchema } from '../../utils/validators';
import * as faqs from './faq.service';
import {
  createFaqSchema,
  listFaqsQuery,
  publicFaqsQuery,
  updateFaqSchema,
  type CreateFaqInput,
  type ListFaqsQuery,
  type UpdateFaqInput,
} from './faq.validation';

export const faqPublicRouter = Router();
faqPublicRouter.get('/', validate({ query: publicFaqsQuery }), async (req, res) => {
  const { category } = req.query as { category?: string };
  const [items, categories] = await Promise.all([faqs.listActiveFaqs(category), faqs.listFaqCategories(true)]);
  sendSuccess(res, { items, categories });
});

export const faqAdminRouter = Router();
faqAdminRouter.get('/', validate({ query: listFaqsQuery }), async (req, res) => {
  const { items, meta } = await faqs.listFaqs(req.query as unknown as ListFaqsQuery);
  sendSuccess(res, items, { meta });
});
faqAdminRouter.get('/categories', async (_req, res) => {
  sendSuccess(res, await faqs.listFaqCategories());
});
faqAdminRouter.post('/', validate({ body: createFaqSchema }), async (req, res) => {
  sendSuccess(res, await faqs.createFaq(req.body as CreateFaqInput), { status: 201, message: 'FAQ created' });
});
faqAdminRouter.patch('/reorder', validate({ body: reorderSchema }), async (req, res) => {
  await faqs.reorderFaqs((req.body as { ids: string[] }).ids);
  sendSuccess(res, null, { message: 'FAQ order updated' });
});
faqAdminRouter.get('/:id', validate({ params: idParamsSchema }), async (req, res) => {
  sendSuccess(res, await faqs.getFaq(req.params.id as string));
});
faqAdminRouter.patch('/:id', validate({ params: idParamsSchema, body: updateFaqSchema }), async (req, res) => {
  sendSuccess(res, await faqs.updateFaq(req.params.id as string, req.body as UpdateFaqInput), { message: 'FAQ updated' });
});
faqAdminRouter.delete('/:id', validate({ params: idParamsSchema }), async (req, res) => {
  await faqs.deleteFaq(req.params.id as string);
  sendSuccess(res, null, { message: 'FAQ deleted' });
});
