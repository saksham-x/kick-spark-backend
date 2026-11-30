import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api, closeTestDb, connectTestDb, loginAsAdmin, resetDb } from './helpers';

beforeAll(connectTestDb);
beforeEach(resetDb);
afterAll(closeTestDb);

const enquiry = {
  fullName: 'Alex Example',
  email: 'alex@example.com',
  subject: 'New website project',
  message: 'We would like to discuss a new website for our organisation.',
  interestedService: 'Website Development',
};

const enquiries = () => mongoose.connection.collection('contactenquiries');

describe('Public contact form', () => {
  it('stores a valid enquiry', async () => {
    const res = await api().post('/api/v1/public/contact-enquiries').send(enquiry);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(await enquiries().countDocuments()).toBe(1);
  });

  it('returns field-level validation errors', async () => {
    const res = await api().post('/api/v1/public/contact-enquiries').send({ fullName: 'A', email: 'nope', message: 'short' });
    expect(res.status).toBe(400);
    const paths = res.body.errors.map((e: { path: string }) => e.path);
    expect(paths).toEqual(expect.arrayContaining(['fullName', 'email', 'subject', 'message']));
    expect(await enquiries().countDocuments()).toBe(0);
  });

  it('silently discards honeypot submissions', async () => {
    const res = await api().post('/api/v1/public/contact-enquiries').send({ ...enquiry, website: 'http://spam.example' });
    expect(res.status).toBe(201);
    expect(await enquiries().countDocuments()).toBe(0);
  });

  it('rate limits repeated submissions', async () => {
    process.env.RATE_LIMIT_IN_TESTS = 'true';
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 7; i += 1) {
        statuses.push((await api().post('/api/v1/public/contact-enquiries').send(enquiry)).status);
      }
      expect(statuses).toContain(429);
    } finally {
      delete process.env.RATE_LIMIT_IN_TESTS;
    }
  });
});

describe('Enquiry management', () => {
  it('lists, filters, updates and deletes enquiries', async () => {
    const session = await loginAsAdmin();
    await api().post('/api/v1/public/contact-enquiries').send(enquiry);
    await api().post('/api/v1/public/contact-enquiries').send({ ...enquiry, fullName: 'Sam Sample', subject: 'Mobile app' });

    const all = await api().get('/api/v1/admin/contact-enquiries').set(session.auth);
    expect(all.body.meta.total).toBe(2);
    const id = all.body.data.find((e: { fullName: string }) => e.fullName === 'Sam Sample')._id;

    expect((await api().get('/api/v1/admin/contact-enquiries?status=unread').set(session.auth)).body.meta.total).toBe(2);

    const replied = await api().patch(`/api/v1/admin/contact-enquiries/${id}`).set(session.auth).send({ isReplied: true });
    expect(replied.body.data).toMatchObject({ isReplied: true, isRead: true });
    expect(replied.body.data.repliedAt).toEqual(expect.any(String));

    expect((await api().get('/api/v1/admin/contact-enquiries?status=unread').set(session.auth)).body.meta.total).toBe(1);
    expect((await api().get('/api/v1/admin/contact-enquiries?search=sam').set(session.auth)).body.meta.total).toBe(1);

    await api().patch(`/api/v1/admin/contact-enquiries/${id}`).set(session.auth).send({ isArchived: true });
    expect((await api().get('/api/v1/admin/contact-enquiries').set(session.auth)).body.meta.total).toBe(1);
    expect((await api().get('/api/v1/admin/contact-enquiries?status=archived').set(session.auth)).body.meta.total).toBe(1);

    expect((await api().delete(`/api/v1/admin/contact-enquiries/${id}`).set(session.auth)).status).toBe(200);
    expect(await enquiries().countDocuments()).toBe(1);
  });
});

describe('Contact settings', () => {
  it('starts empty and can be updated', async () => {
    const empty = await api().get('/api/v1/public/contact-settings');
    expect(empty.body.data).toMatchObject({ email: '', phone: '' });

    const session = await loginAsAdmin();
    const res = await api()
      .patch('/api/v1/admin/contact-settings')
      .set(session.auth)
      .send({ email: 'hello@kickspark.test', linkedinUrl: 'https://www.linkedin.com/company/example' });
    expect(res.status).toBe(200);
    expect((await api().get('/api/v1/public/contact-settings')).body.data.email).toBe('hello@kickspark.test');

    const invalid = await api().patch('/api/v1/admin/contact-settings').set(session.auth).send({ facebookUrl: 'not a url' });
    expect(invalid.status).toBe(400);
  });
});
