import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api, closeTestDb, connectTestDb, loginAsAdmin, resetDb, type Session } from './helpers';

beforeAll(connectTestDb);
afterAll(closeTestDb);

let session: Session;
beforeEach(async () => {
  await resetDb();
  session = await loginAsAdmin();
});

// A valid 1×1 transparent PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

const upload = (buffer: Buffer, filename: string, contentType: string) =>
  api().post('/api/v1/admin/media').set(session.auth).attach('file', buffer, { filename, contentType }).field('alt', 'Test image');

describe('Media uploads', () => {
  it('uploads a valid PNG, records metadata and serves it', async () => {
    const res = await upload(PNG, '../../evil.png', 'image/png');
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ mimeType: 'image/png', width: 1, height: 1, alt: 'Test image', originalName: 'evil.png' });
    expect(res.body.data.filename).toMatch(/^[a-z0-9]+-[0-9a-f-]{36}\.png$/);

    const path = new URL(res.body.data.url).pathname;
    const served = await api().get(path);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toBe('image/png');
  });

  it('rejects files whose content is not an image, regardless of declared type', async () => {
    const res = await upload(Buffer.from('<?php echo "hi"; ?>'), 'shell.png', 'image/png');
    expect(res.status).toBe(415);
  });

  it('rejects disallowed MIME types', async () => {
    const res = await upload(Buffer.from('<svg/>'), 'image.svg', 'image/svg+xml');
    expect(res.status).toBe(415);
  });

  it('enforces the configured size limit', async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(1.2 * 1024 * 1024)]);
    const res = await upload(big, 'big.png', 'image/png');
    expect(res.status).toBe(413);
  });

  it('prevents deleting media that is still referenced', async () => {
    const media = (await upload(PNG, 'cover.png', 'image/png')).body.data;
    const service = await api()
      .post('/api/v1/admin/services')
      .set(session.auth)
      .send({ title: 'With Image', shortDescription: 'Service with an image.', featuredImage: media.url });

    const blocked = await api().delete(`/api/v1/admin/media/${media._id}`).set(session.auth);
    expect(blocked.status).toBe(409);
    expect(blocked.body.errors.references[0]).toMatchObject({ type: 'service', title: 'With Image' });

    await api().patch(`/api/v1/admin/services/${service.body.data._id}`).set(session.auth).send({ featuredImage: '' });
    expect((await api().delete(`/api/v1/admin/media/${media._id}`).set(session.auth)).status).toBe(200);
    expect((await api().get(new URL(media.url).pathname)).status).toBe(404);
  });

  it('lists media with pagination', async () => {
    await upload(PNG, 'a.png', 'image/png');
    await upload(PNG, 'b.png', 'image/png');
    const res = await api().get('/api/v1/admin/media?limit=1').set(session.auth);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toMatchObject({ total: 2, totalPages: 2 });
  });
});
