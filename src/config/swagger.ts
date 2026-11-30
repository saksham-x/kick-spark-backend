import { env } from './env';

type Method = 'get' | 'post' | 'patch' | 'delete';

interface RouteDoc {
  method: Method;
  path: string;
  tag: string;
  summary: string;
  auth?: boolean;
  body?: string;
  query?: string[];
  paginated?: boolean;
  multipart?: boolean;
}

const crud = (tag: string, base: string, schema: string, extra: RouteDoc[] = []): RouteDoc[] => [
  { method: 'get', path: base, tag, summary: `List ${tag.toLowerCase()}`, auth: true, paginated: true, query: ['page', 'limit', 'search', 'sort', 'order'] },
  { method: 'post', path: base, tag, summary: `Create ${schema}`, auth: true, body: schema },
  { method: 'get', path: `${base}/{id}`, tag, summary: `Get ${schema} by ID`, auth: true },
  { method: 'patch', path: `${base}/{id}`, tag, summary: `Update ${schema}`, auth: true, body: schema },
  { method: 'delete', path: `${base}/{id}`, tag, summary: `Delete ${schema}`, auth: true },
  ...extra,
];

const routes: RouteDoc[] = [
  // Public
  { method: 'get', path: '/public/home', tag: 'Public', summary: 'Aggregated homepage content' },
  { method: 'get', path: '/public/about', tag: 'Public', summary: 'About page content' },
  { method: 'get', path: '/public/services', tag: 'Public', summary: 'Published services' },
  { method: 'get', path: '/public/services/{slug}', tag: 'Public', summary: 'Published service by slug' },
  { method: 'get', path: '/public/team', tag: 'Public', summary: 'Active team members' },
  { method: 'get', path: '/public/blogs', tag: 'Public', summary: 'Published blog posts', paginated: true, query: ['page', 'limit', 'search', 'category', 'tag', 'featured'] },
  { method: 'get', path: '/public/blogs/{slug}', tag: 'Public', summary: 'Published blog post with related posts' },
  { method: 'get', path: '/public/blog-categories', tag: 'Public', summary: 'Categories with published posts' },
  { method: 'get', path: '/public/faqs', tag: 'Public', summary: 'Active FAQs and categories', query: ['category'] },
  { method: 'get', path: '/public/contact-settings', tag: 'Public', summary: 'Public contact information' },
  { method: 'post', path: '/public/contact-enquiries', tag: 'Public', summary: 'Submit a contact enquiry (rate limited)', body: 'ContactEnquiryInput' },
  { method: 'get', path: '/public/sitemap', tag: 'Public', summary: 'Slugs for sitemap generation' },
  // Auth
  { method: 'post', path: '/auth/login', tag: 'Auth', summary: 'Sign in; sets the HttpOnly refresh cookie', body: 'LoginInput' },
  { method: 'post', path: '/auth/refresh', tag: 'Auth', summary: 'Rotate refresh token and issue a new access token (requires X-Requested-With: XMLHttpRequest)' },
  { method: 'post', path: '/auth/logout', tag: 'Auth', summary: 'Revoke the current session (requires X-Requested-With: XMLHttpRequest)' },
  { method: 'get', path: '/auth/me', tag: 'Auth', summary: 'Authenticated user profile', auth: true },
  { method: 'patch', path: '/auth/change-password', tag: 'Auth', summary: 'Change password and sign out other sessions', auth: true, body: 'ChangePasswordInput' },
  // Admin
  { method: 'get', path: '/admin/dashboard', tag: 'Admin: Dashboard', summary: 'Dashboard statistics', auth: true },
  { method: 'get', path: '/admin/about', tag: 'Admin: About', summary: 'Get About page', auth: true },
  { method: 'patch', path: '/admin/about', tag: 'Admin: About', summary: 'Update About page', auth: true, body: 'About' },
  ...crud('Admin: Services', '/admin/services', 'Service', [
    { method: 'patch', path: '/admin/services/reorder', tag: 'Admin: Services', summary: 'Reorder services', auth: true, body: 'ReorderInput' },
  ]),
  ...crud('Admin: Team', '/admin/team', 'TeamMember', [
    { method: 'patch', path: '/admin/team/reorder', tag: 'Admin: Team', summary: 'Reorder team members', auth: true, body: 'ReorderInput' },
  ]),
  ...crud('Admin: Blog', '/admin/blogs', 'BlogPost', [
    { method: 'patch', path: '/admin/blogs/{id}/status', tag: 'Admin: Blog', summary: 'Publish or unpublish a post', auth: true, body: 'StatusInput' },
  ]),
  { method: 'get', path: '/admin/blog-categories', tag: 'Admin: Blog', summary: 'List blog categories', auth: true },
  { method: 'post', path: '/admin/blog-categories', tag: 'Admin: Blog', summary: 'Create category', auth: true, body: 'BlogCategory' },
  { method: 'patch', path: '/admin/blog-categories/{id}', tag: 'Admin: Blog', summary: 'Update category', auth: true, body: 'BlogCategory' },
  { method: 'delete', path: '/admin/blog-categories/{id}', tag: 'Admin: Blog', summary: 'Delete an unused category', auth: true },
  ...crud('Admin: FAQs', '/admin/faqs', 'Faq', [
    { method: 'get', path: '/admin/faqs/categories', tag: 'Admin: FAQs', summary: 'Distinct FAQ categories', auth: true },
    { method: 'patch', path: '/admin/faqs/reorder', tag: 'Admin: FAQs', summary: 'Reorder FAQs', auth: true, body: 'ReorderInput' },
  ]),
  { method: 'get', path: '/admin/contact-settings', tag: 'Admin: Contact', summary: 'Get contact settings', auth: true },
  { method: 'patch', path: '/admin/contact-settings', tag: 'Admin: Contact', summary: 'Update contact settings', auth: true, body: 'ContactSettings' },
  { method: 'get', path: '/admin/contact-enquiries', tag: 'Admin: Contact', summary: 'List enquiries', auth: true, paginated: true, query: ['page', 'limit', 'search', 'status', 'sort', 'order'] },
  { method: 'get', path: '/admin/contact-enquiries/{id}', tag: 'Admin: Contact', summary: 'Get enquiry', auth: true },
  { method: 'patch', path: '/admin/contact-enquiries/{id}', tag: 'Admin: Contact', summary: 'Mark read/unread, replied or archived', auth: true, body: 'EnquiryUpdate' },
  { method: 'delete', path: '/admin/contact-enquiries/{id}', tag: 'Admin: Contact', summary: 'Delete enquiry', auth: true },
  { method: 'get', path: '/admin/media', tag: 'Admin: Media', summary: 'List uploaded media', auth: true, paginated: true, query: ['page', 'limit', 'search'] },
  { method: 'post', path: '/admin/media', tag: 'Admin: Media', summary: 'Upload an image (JPEG, PNG, WebP)', auth: true, multipart: true },
  { method: 'patch', path: '/admin/media/{id}', tag: 'Admin: Media', summary: 'Update alt text', auth: true, body: 'MediaAlt' },
  { method: 'delete', path: '/admin/media/{id}', tag: 'Admin: Media', summary: 'Delete media (409 if still referenced)', auth: true },
];

const queryParam = (name: string) => ({
  name,
  in: 'query',
  required: false,
  schema: name === 'page' || name === 'limit' ? { type: 'integer', minimum: 1 } : { type: 'string' },
});

function buildPaths() {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const r of routes) {
    const pathParams = [...r.path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
    const operation: Record<string, unknown> = {
      tags: [r.tag],
      summary: r.summary,
      parameters: [...pathParams, ...(r.query ?? []).map(queryParam)],
      responses: {
        '200': { description: 'Success', content: { 'application/json': { schema: { $ref: r.paginated ? '#/components/schemas/PaginatedResponse' : '#/components/schemas/SuccessResponse' } } } },
        '400': { $ref: '#/components/responses/Error' },
        ...(r.auth ? { '401': { $ref: '#/components/responses/Error' } } : {}),
      },
      ...(r.auth ? { security: [{ bearerAuth: [] }] } : {}),
    };
    if (r.body) {
      operation.requestBody = { required: true, content: { 'application/json': { schema: { type: 'object', description: r.body } } } };
    }
    if (r.multipart) {
      operation.requestBody = {
        required: true,
        content: {
          'multipart/form-data': {
            schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' }, alt: { type: 'string' } }, required: ['file'] },
          },
        },
      };
    }
    paths[r.path] = { ...(paths[r.path] ?? {}), [r.method]: operation };
  }
  return paths;
}

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'KickSpark Technologies API',
    version: '1.0.0',
    description:
      'REST API for the KickSpark website and CMS. Admin endpoints require a Bearer access token obtained from /auth/login. ' +
      'Responses follow { success, message, data, meta? }.',
  },
  servers: [{ url: `${env.PUBLIC_API_URL}/api/v1` }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      SuccessResponse: {
        type: 'object',
        properties: { success: { type: 'boolean', example: true }, message: { type: 'string' }, data: {} },
      },
      PaginatedResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'array', items: {} },
          meta: {
            type: 'object',
            properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, totalPages: { type: 'integer' } },
          },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          code: { type: 'string' },
          errors: { type: 'array', items: { type: 'object', properties: { path: { type: 'string' }, message: { type: 'string' } } } },
        },
      },
    },
    responses: {
      Error: { description: 'Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
    },
  },
  paths: buildPaths(),
};
