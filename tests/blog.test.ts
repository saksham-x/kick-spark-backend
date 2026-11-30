import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api, closeTestDb, connectTestDb, loginAsAdmin, resetDb, type Session } from './helpers';

beforeAll(connectTestDb);
afterAll(closeTestDb);

let session: Session;
let categoryId: string;

beforeEach(async () => {
  await resetDb();
  session = await loginAsAdmin();
  const cat = await api().post('/api/v1/admin/blog-categories').set(session.auth).send({ name: 'Engineering' });
  categoryId = cat.body.data._id;
});

const post = (overrides: Record<string, unknown> = {}) => ({
  title: 'Building Reliable APIs',
  excerpt: 'Lessons on designing dependable REST APIs.',
  content: '<h2>Intro</h2><p>Hello <a href="javascript:alert(1)">link</a></p><img src="x" onerror="alert(1)"><script>alert(1)</script>',
  authorName: 'KickSpark Team',
  tags: ['API', 'api', 'Node'],
  ...overrides,
});

const create = (body: Record<string, unknown>) => api().post('/api/v1/admin/blogs').set(session.auth).send(body);

describe('Blog posts', () => {
  it('sanitises rich text and normalises tags', async () => {
    const res = await create(post({ category: categoryId }));
    expect(res.status).toBe(201);
    const { content, tags, readingTime, slug, publishedAt, category } = res.body.data;
    expect(content).not.toMatch(/script|onerror|javascript:/i);
    expect(content).toContain('<h2>Intro</h2>');
    expect(tags).toEqual(['api', 'node']);
    expect(readingTime).toBeGreaterThanOrEqual(1);
    expect(slug).toBe('building-reliable-apis');
    expect(publishedAt).toBeNull();
    expect(category).toMatchObject({ name: 'Engineering', slug: 'engineering' });
  });

  it('sets publishedAt when publishing and hides drafts publicly', async () => {
    const draft = await create(post());
    const id = draft.body.data._id;

    expect((await api().get('/api/v1/public/blogs/building-reliable-apis')).status).toBe(404);
    expect((await api().get('/api/v1/public/blogs')).body.data).toHaveLength(0);

    const published = await api().patch(`/api/v1/admin/blogs/${id}/status`).set(session.auth).send({ status: 'published' });
    expect(published.status).toBe(200);
    expect(published.body.data.publishedAt).toEqual(expect.any(String));

    const pub = await api().get('/api/v1/public/blogs/building-reliable-apis');
    expect(pub.status).toBe(200);
    expect(pub.body.data.related).toEqual([]);

    await api().patch(`/api/v1/admin/blogs/${id}/status`).set(session.auth).send({ status: 'draft' });
    expect((await api().get('/api/v1/public/blogs/building-reliable-apis')).status).toBe(404);
  });

  it('does not expose posts scheduled in the future', async () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    await create(post({ status: 'published', publishedAt: future }));
    expect((await api().get('/api/v1/public/blogs')).body.data).toHaveLength(0);
  });

  it('rejects duplicate slugs and unknown categories', async () => {
    await create(post({ slug: 'my-post' }));
    expect((await create(post({ title: 'Another', slug: 'my-post' }))).status).toBe(409);
    expect((await create(post({ title: 'Third', category: '507f1f77bcf86cd799439011' }))).status).toBe(400);
  });

  it('paginates, searches and filters published posts', async () => {
    for (let i = 1; i <= 7; i += 1) {
      await create(post({ title: `Post number ${i}`, status: 'published', category: i <= 3 ? categoryId : null, tags: i === 7 ? ['special'] : [] }));
    }
    const page = await api().get('/api/v1/public/blogs?page=2&limit=3');
    expect(page.body.data).toHaveLength(3);
    expect(page.body.meta).toEqual({ page: 2, limit: 3, total: 7, totalPages: 3 });

    expect((await api().get('/api/v1/public/blogs?category=engineering')).body.meta.total).toBe(3);
    expect((await api().get('/api/v1/public/blogs?tag=special')).body.meta.total).toBe(1);
    expect((await api().get('/api/v1/public/blogs?search=number%205')).body.meta.total).toBe(1);
    expect((await api().get('/api/v1/public/blogs?search=.*')).body.meta.total).toBe(0);

    const list = (await api().get('/api/v1/public/blogs')).body.data;
    expect(list[0].content).toBeUndefined();

    const cats = await api().get('/api/v1/public/blog-categories');
    expect(cats.body.data).toEqual([expect.objectContaining({ slug: 'engineering', postCount: 3 })]);
  });

  it('returns related posts from the same category', async () => {
    await create(post({ title: 'Main', status: 'published', category: categoryId }));
    await create(post({ title: 'Sibling', status: 'published', category: categoryId }));
    const res = await api().get('/api/v1/public/blogs/main');
    expect(res.body.data.related.map((r: { title: string }) => r.title)).toEqual(['Sibling']);
  });

  it('blocks deleting a category that still has posts', async () => {
    await create(post({ category: categoryId }));
    const res = await api().delete(`/api/v1/admin/blog-categories/${categoryId}`).set(session.auth);
    expect(res.status).toBe(409);
  });
});
