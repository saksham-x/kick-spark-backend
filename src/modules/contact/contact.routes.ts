import { Router } from 'express';
import { contactLimiter } from '../../middlewares/rateLimiters';
import { validate } from '../../middlewares/validate';
import { idParamsSchema } from '../../utils/validators';
import * as controller from './contact.controller';
import { createEnquirySchema, listEnquiriesQuery, updateContactSettingsSchema, updateEnquirySchema } from './contact.validation';

export const contactSettingsPublicRouter = Router();
contactSettingsPublicRouter.get('/', controller.getSettings);

export const contactEnquiriesPublicRouter = Router();
contactEnquiriesPublicRouter.post('/', contactLimiter, validate({ body: createEnquirySchema }), controller.submitEnquiry);

export const contactSettingsAdminRouter = Router();
contactSettingsAdminRouter.get('/', controller.getSettings);
contactSettingsAdminRouter.patch('/', validate({ body: updateContactSettingsSchema }), controller.updateSettings);

export const contactEnquiriesAdminRouter = Router();
contactEnquiriesAdminRouter.get('/', validate({ query: listEnquiriesQuery }), controller.listEnquiries);
contactEnquiriesAdminRouter.get('/:id', validate({ params: idParamsSchema }), controller.getEnquiry);
contactEnquiriesAdminRouter.patch('/:id', validate({ params: idParamsSchema, body: updateEnquirySchema }), controller.updateEnquiry);
contactEnquiriesAdminRouter.delete('/:id', validate({ params: idParamsSchema }), controller.deleteEnquiry);
