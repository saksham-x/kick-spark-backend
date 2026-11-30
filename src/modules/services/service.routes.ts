import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { idParamsSchema, reorderSchema, slugParamsSchema } from '../../utils/validators';
import * as controller from './service.controller';
import { createServiceSchema, listServicesQuery, updateServiceSchema } from './service.validation';

export const servicesPublicRouter = Router();
servicesPublicRouter.get('/', controller.listPublic);
servicesPublicRouter.get('/:slug', validate({ params: slugParamsSchema }), controller.getPublic);

export const servicesAdminRouter = Router();
servicesAdminRouter.get('/', validate({ query: listServicesQuery }), controller.list);
servicesAdminRouter.post('/', validate({ body: createServiceSchema }), controller.create);
servicesAdminRouter.patch('/reorder', validate({ body: reorderSchema }), controller.reorder);
servicesAdminRouter.get('/:id', validate({ params: idParamsSchema }), controller.getOne);
servicesAdminRouter.patch('/:id', validate({ params: idParamsSchema, body: updateServiceSchema }), controller.update);
servicesAdminRouter.delete('/:id', validate({ params: idParamsSchema }), controller.remove);
