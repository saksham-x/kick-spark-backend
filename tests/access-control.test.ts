import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api, closeTestDb, connectTestDb, loginAsAdmin, resetDb } from './helpers';

beforeAll(connectTestDb);
beforeEach(resetDb);
afterAll(closeTestDb);

const adminEndpoints: Array<[method: 'get' | 'post' | 'patch' | 'delete', path: string]> = [
  ['get', '/api/v1/admin/dashboard'],
  ['get', '/api/v1/admin/about'],
  ['patch', '/api/v1/admin/about'],
  ['get', '/api/v1/admin/services'],
  ['post', '/api/v1/admin/services'],
  ['delete', '/api/v1/admin/services/507f1f77bcf86cd799439011'],
  ['get', '/api/v1/admin/team'],
  ['get', '/api/v1/admin/blogs'],
  ['get', '/api/v1/admin/blog-categories'],
  ['get', '/api/v1/admin/faqs'],
  ['get', '/api/v1/admin/contact-settings'],
  ['get', '/api/v1/admin/contact-enquiries'],
  ['get', '/api/v1/admin/media'],
  ['post', '/api/v1/admin/media'],
];

describe('administrative routes', () => {
  it.each(adminEndpoints)('%s %s requires authentication', async (method, path) => {
    const res = await api()[method](path);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects a token signed with a different secret', async () => {
    const forged =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzaWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJyb2xlIjoiYWRtaW4iLCJzdWIiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEifQ.' +
      'c2lnbmF0dXJlLWlzLW5vdC12YWxpZA';
    const res = await api().get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('allows an authenticated administrator', async () => {
    const session = await loginAsAdmin();
    const res = await api().get('/api/v1/admin/dashboard').set(session.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.stats).toMatchObject({ totalServices: 0, totalEnquiries: 0 });
  });

  it('validates MongoDB IDs before querying', async () => {
    const session = await loginAsAdmin();
    const res = await api().get('/api/v1/admin/services/not-an-id').set(session.auth);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns a consistent 404 for unknown routes', async () => {
    const res = await api().get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, code: 'NOT_FOUND' });
    expect(res.body.stack).toBeUndefined();
  });
});

describe('health check', () => {
  it('reports database connectivity', async () => {
    const res = await api().get('/health');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'ok', database: 'connected' });
  });
});

describe('About singleton', () => {
  it('updates the about page and exposes it publicly', async () => {
    const session = await loginAsAdmin();
    const update = await api()
      .patch('/api/v1/admin/about')
      .set(session.auth)
      .send({ pageTitle: 'About Us', mission: 'Our mission', coreValues: [{ title: 'Quality', description: 'We care' }] });
    expect(update.status).toBe(200);

    const pub = await api().get('/api/v1/public/about');
    expect(pub.status).toBe(200);
    expect(pub.body.data).toMatchObject({ pageTitle: 'About Us', mission: 'Our mission' });
    expect(pub.body.data.coreValues).toHaveLength(1);
  });

  it('rejects invalid image URLs', async () => {
    const session = await loginAsAdmin();
    const res = await api().patch('/api/v1/admin/about').set(session.auth).send({ companyImage: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
  });
});
