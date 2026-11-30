import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { idParamsSchema, reorderSchema } from '../../utils/validators';
import * as controller from './team.controller';
import { createTeamMemberSchema, listTeamQuery, updateTeamMemberSchema } from './team.validation';

export const teamPublicRouter = Router();
teamPublicRouter.get('/', controller.listPublic);

export const teamAdminRouter = Router();
teamAdminRouter.get('/', validate({ query: listTeamQuery }), controller.list);
teamAdminRouter.post('/', validate({ body: createTeamMemberSchema }), controller.create);
teamAdminRouter.patch('/reorder', validate({ body: reorderSchema }), controller.reorder);
teamAdminRouter.get('/:id', validate({ params: idParamsSchema }), controller.getOne);
teamAdminRouter.patch('/:id', validate({ params: idParamsSchema, body: updateTeamMemberSchema }), controller.update);
teamAdminRouter.delete('/:id', validate({ params: idParamsSchema }), controller.remove);
