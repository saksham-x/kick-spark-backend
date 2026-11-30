import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { sendSuccess } from '../../utils/apiResponse';
import { getAbout, updateAbout } from './about.service';
import { updateAboutSchema, type UpdateAboutInput } from './about.validation';

// The singleton module is small enough that its controller lives with its routes.
export const aboutPublicRouter = Router();
aboutPublicRouter.get('/', async (_req, res) => {
  sendSuccess(res, await getAbout());
});

export const aboutAdminRouter = Router();
aboutAdminRouter.get('/', async (_req, res) => {
  sendSuccess(res, await getAbout());
});
aboutAdminRouter.patch('/', validate({ body: updateAboutSchema }), async (req, res) => {
  sendSuccess(res, await updateAbout(req.body as UpdateAboutInput), { message: 'About page updated' });
});
