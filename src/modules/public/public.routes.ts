import { Router } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { aboutPublicRouter } from '../about/about.routes';
import { getAbout } from '../about/about.service';
import { blogCategoriesPublicRouter, blogPublicRouter } from '../blog/blog.routes';
import { listLatestPosts, listSitemapPosts } from '../blog/blog.service';
import { contactEnquiriesPublicRouter, contactSettingsPublicRouter } from '../contact/contact.routes';
import { getContactSettings } from '../contact/contact.service';
import { faqPublicRouter } from '../faq/faq.routes';
import { listActiveFaqs } from '../faq/faq.service';
import { servicesPublicRouter } from '../services/service.routes';
import { listFeaturedServices } from '../services/service.service';
import { ServiceModel } from '../services/service.model';
import { teamPublicRouter } from '../team/team.routes';
import { listFeaturedTeamMembers } from '../team/team.service';

/**
 * Public, unauthenticated read API. Every query here is restricted to
 * published (services, blog posts) or active (team, FAQs) content.
 */
export const publicRouter = Router();

// Public content may be cached briefly by browsers and proxies.
publicRouter.use((req, res, next) => {
  if (req.method === 'GET') res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  next();
});

publicRouter.get('/home', async (_req, res) => {
  const [about, services, team, posts, faqs, contact] = await Promise.all([
    getAbout(),
    listFeaturedServices(6),
    listFeaturedTeamMembers(4),
    listLatestPosts(3),
    listActiveFaqs(undefined, 6),
    getContactSettings(),
  ]);
  sendSuccess(res, {
    about: {
      pageTitle: about.pageTitle,
      subtitle: about.subtitle,
      homeIntro: about.homeIntro,
      mission: about.mission,
      vision: about.vision,
      coreValues: about.coreValues,
      companyImage: about.companyImage,
      companyImageAlt: about.companyImageAlt,
    },
    featuredServices: services,
    featuredTeam: team,
    latestPosts: posts,
    faqs,
    contact,
  });
});

publicRouter.get('/sitemap', async (_req, res) => {
  const [services, posts] = await Promise.all([
    ServiceModel.find({ status: 'published' }).select('slug updatedAt').sort({ order: 1 }).lean(),
    listSitemapPosts(),
  ]);
  sendSuccess(res, {
    services: services.map((s) => ({ slug: s.slug, updatedAt: s.updatedAt })),
    blogs: posts.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt })),
  });
});

publicRouter.use('/about', aboutPublicRouter);
publicRouter.use('/services', servicesPublicRouter);
publicRouter.use('/team', teamPublicRouter);
publicRouter.use('/blogs', blogPublicRouter);
publicRouter.use('/blog-categories', blogCategoriesPublicRouter);
publicRouter.use('/faqs', faqPublicRouter);
publicRouter.use('/contact-settings', contactSettingsPublicRouter);
publicRouter.use('/contact-enquiries', contactEnquiriesPublicRouter);
