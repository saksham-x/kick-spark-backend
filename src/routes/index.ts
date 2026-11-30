import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import { aboutAdminRouter } from '../modules/about/about.routes';
import { authRouter } from '../modules/auth/auth.routes';
import { blogAdminRouter, blogCategoriesAdminRouter } from '../modules/blog/blog.routes';
import { contactEnquiriesAdminRouter, contactSettingsAdminRouter } from '../modules/contact/contact.routes';
import { dashboardAdminRouter } from '../modules/dashboard/dashboard.routes';
import { faqAdminRouter } from '../modules/faq/faq.routes';
import { mediaAdminRouter } from '../modules/media/media.routes';
import { publicRouter } from '../modules/public/public.routes';
import { servicesAdminRouter } from '../modules/services/service.routes';
import { teamAdminRouter } from '../modules/team/team.routes';

export const apiRouter = Router();

apiRouter.use('/public', publicRouter);
apiRouter.use('/auth', authRouter);

const adminRouter = Router();
// Every administrative route requires a valid session and the admin role.
adminRouter.use(authenticate, authorize('admin'));
adminRouter.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
adminRouter.use('/dashboard', dashboardAdminRouter);
adminRouter.use('/about', aboutAdminRouter);
adminRouter.use('/services', servicesAdminRouter);
adminRouter.use('/team', teamAdminRouter);
adminRouter.use('/blogs', blogAdminRouter);
adminRouter.use('/blog-categories', blogCategoriesAdminRouter);
adminRouter.use('/faqs', faqAdminRouter);
adminRouter.use('/contact-settings', contactSettingsAdminRouter);
adminRouter.use('/contact-enquiries', contactEnquiriesAdminRouter);
adminRouter.use('/media', mediaAdminRouter);

apiRouter.use('/admin', adminRouter);
