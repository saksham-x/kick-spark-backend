import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api, closeTestDb, connectTestDb, loginAsAdmin, resetDb, type Session } from './helpers';

beforeAll(connectTestDb);
afterAll(closeTestDb);

let session: Session;
beforeEach(async () => {
  await resetDb();
  session = await loginAsAdmin();
});

describe('Team members', () => {
  it('supports CRUD and hides inactive members publicly', async () => {
    const active = await api().post('/api/v1/admin/team').set(session.auth).send({ fullName: 'Placeholder One', designation: 'Engineer' });
    expect(active.status).toBe(201);
    const inactive = await api()
      .post('/api/v1/admin/team')
      .set(session.auth)
      .send({ fullName: 'Placeholder Two', designation: 'Designer', isActive: false });

    const pub = await api().get('/api/v1/public/team');
    expect(pub.body.data.map((m: { fullName: string }) => m.fullName)).toEqual(['Placeholder One']);

    const updated = await api().patch(`/api/v1/admin/team/${inactive.body.data._id}`).set(session.auth).send({ isActive: true });
    expect(updated.body.data.isActive).toBe(true);
    expect((await api().get('/api/v1/public/team')).body.data).toHaveLength(2);

    expect((await api().delete(`/api/v1/admin/team/${active.body.data._id}`).set(session.auth)).status).toBe(200);
  });

  it('validates optional URLs and email', async () => {
    const res = await api()
      .post('/api/v1/admin/team')
      .set(session.auth)
      .send({ fullName: 'Someone', designation: 'Role', email: 'bad', linkedinUrl: 'ftp://x' });
    expect(res.status).toBe(400);
  });
});

describe('FAQs', () => {
  it('supports CRUD, category filtering and enabling/disabling', async () => {
    const a = await api().post('/api/v1/admin/faqs').set(session.auth).send({ question: 'What do you do?', answer: 'Software.', category: 'General' });
    const b = await api().post('/api/v1/admin/faqs').set(session.auth).send({ question: 'How much does it cost?', answer: 'It depends.', category: 'Pricing' });
    expect(a.status).toBe(201);

    const pub = await api().get('/api/v1/public/faqs');
    expect(pub.body.data.items).toHaveLength(2);
    expect(pub.body.data.categories).toEqual(['General', 'Pricing']);

    expect((await api().get('/api/v1/public/faqs?category=Pricing')).body.data.items).toHaveLength(1);

    await api().patch(`/api/v1/admin/faqs/${b.body.data._id}`).set(session.auth).send({ isActive: false });
    const after = await api().get('/api/v1/public/faqs');
    expect(after.body.data.items.map((f: { question: string }) => f.question)).toEqual(['What do you do?']);
    expect(after.body.data.categories).toEqual(['General']);

    const reorder = await api().patch('/api/v1/admin/faqs/reorder').set(session.auth).send({ ids: [b.body.data._id, a.body.data._id] });
    expect(reorder.status).toBe(200);
    const list = await api().get('/api/v1/admin/faqs').set(session.auth);
    expect(list.body.data[0]._id).toBe(b.body.data._id);

    expect((await api().delete(`/api/v1/admin/faqs/${a.body.data._id}`).set(session.auth)).status).toBe(200);
  });
});

describe('Public homepage aggregate', () => {
  it('returns only public content', async () => {
    await api().post('/api/v1/admin/services').set(session.auth).send({ title: 'Visible', shortDescription: 'A published service.', status: 'published' });
    await api().post('/api/v1/admin/services').set(session.auth).send({ title: 'Hidden', shortDescription: 'A draft service here.', status: 'draft' });

    const res = await api().get('/api/v1/public/home');
    expect(res.status).toBe(200);
    expect(res.body.data.featuredServices.map((s: { title: string }) => s.title)).toEqual(['Visible']);
    expect(res.body.data).toHaveProperty('contact');
    expect(res.body.data).toHaveProperty('latestPosts');
  });
});
