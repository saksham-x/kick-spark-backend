import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api, closeTestDb, connectTestDb, loginAsAdmin, resetDb, type Session } from './helpers';

beforeAll(connectTestDb);
afterAll(closeTestDb);

let session: Session;
beforeEach(async () => {
  await resetDb();
  session = await loginAsAdmin();
});

const base = {
  title: 'Cloud Solutions',
  shortDescription: 'Reliable cloud architecture and migration services.',
  fullDescription: '<p>Details</p><script>alert(1)</script>',
  features: ['Architecture'],
  benefits: ['Scalability'],
  icon: 'cloud',
};

const create = (body: Record<string, unknown>) => api().post('/api/v1/admin/services').set(session.auth).send(body);

describe('Services CRUD', () => {
  it('creates a service with a generated slug and sanitised description', async () => {
    const res = await create({ ...base, status: 'published' });
    expect(res.status).toBe(201);
    expect(res.body.data.slug).toBe('cloud-solutions');
    expect(res.body.data.fullDescription).toBe('<p>Details</p>');
    expect(res.body.data.createdAt).toBeDefined();
  });

  it('reads, updates and deletes a service', async () => {
    const { body } = await create(base);
    const id = body.data._id as string;

    expect((await api().get(`/api/v1/admin/services/${id}`).set(session.auth)).body.data.title).toBe('Cloud Solutions');

    const updated = await api().patch(`/api/v1/admin/services/${id}`).set(session.auth).send({ title: 'Cloud Platforms', isFeatured: true });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ title: 'Cloud Platforms', isFeatured: true, slug: 'cloud-solutions' });

    expect((await api().delete(`/api/v1/admin/services/${id}`).set(session.auth)).status).toBe(200);
    expect((await api().get(`/api/v1/admin/services/${id}`).set(session.auth)).status).toBe(404);
  });

  it('generates unique slugs for duplicate titles', async () => {
    await create(base);
    const second = await create(base);
    expect(second.status).toBe(201);
    expect(second.body.data.slug).toBe('cloud-solutions-2');
  });

  it('rejects an explicitly duplicated slug with 409', async () => {
    await create({ ...base, slug: 'cloud' });
    const dup = await create({ ...base, title: 'Other', slug: 'cloud' });
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe('CONFLICT');

    const other = await create({ ...base, title: 'Other' });
    const patch = await api().patch(`/api/v1/admin/services/${other.body.data._id}`).set(session.auth).send({ slug: 'cloud' });
    expect(patch.status).toBe(409);
  });

  it('validates required fields and enums', async () => {
    const res = await create({ title: 'X', icon: 'not-an-icon' });
    expect(res.status).toBe(400);
    const paths = res.body.errors.map((e: { path: string }) => e.path);
    expect(paths).toEqual(expect.arrayContaining(['title', 'shortDescription', 'icon']));
  });

  it('paginates, searches and filters the admin list', async () => {
    for (let i = 1; i <= 12; i += 1) {
      await create({ ...base, title: `Service ${i}`, status: i % 2 ? 'published' : 'draft' });
    }
    const page2 = await api().get('/api/v1/admin/services?page=2&limit=5').set(session.auth);
    expect(page2.body.data).toHaveLength(5);
    expect(page2.body.meta).toEqual({ page: 2, limit: 5, total: 12, totalPages: 3 });

    const drafts = await api().get('/api/v1/admin/services?status=draft&limit=50').set(session.auth);
    expect(drafts.body.meta.total).toBe(6);

    const search = await api().get('/api/v1/admin/services?search=Service%2011').set(session.auth);
    expect(search.body.data).toHaveLength(1);

    const badLimit = await api().get('/api/v1/admin/services?limit=1000').set(session.auth);
    expect(badLimit.status).toBe(400);
  });

  it('reorders services', async () => {
    const a = (await create({ ...base, title: 'Alpha' })).body.data._id;
    const b = (await create({ ...base, title: 'Beta' })).body.data._id;
    const res = await api().patch('/api/v1/admin/services/reorder').set(session.auth).send({ ids: [b, a] });
    expect(res.status).toBe(200);
    const list = await api().get('/api/v1/admin/services?sort=order').set(session.auth);
    expect(list.body.data.map((s: { title: string }) => s.title)).toEqual(['Beta', 'Alpha']);
  });
});

describe('Public services visibility', () => {
  it('only exposes published services', async () => {
    await create({ ...base, title: 'Published One', status: 'published' });
    await create({ ...base, title: 'Secret Draft', status: 'draft' });

    const list = await api().get('/api/v1/public/services');
    expect(list.status).toBe(200);
    expect(list.body.data.map((s: { title: string }) => s.title)).toEqual(['Published One']);

    expect((await api().get('/api/v1/public/services/published-one')).status).toBe(200);
    expect((await api().get('/api/v1/public/services/secret-draft')).status).toBe(404);
  });
});
