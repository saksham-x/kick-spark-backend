import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, api, closeTestDb, connectTestDb, csrfHeaders, extractRefreshCookie, loginAsAdmin, resetDb } from './helpers';

beforeAll(connectTestDb);
beforeEach(resetDb);
afterAll(closeTestDb);

describe('POST /auth/login', () => {
  it('signs in with valid credentials and sets a secure HttpOnly refresh cookie', async () => {
    await loginAsAdmin();
    const res = await api().post('/api/v1/auth/login').send({ email: ADMIN.email, password: ADMIN.password });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ email: ADMIN.email, role: 'admin' });
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const cookie = ([] as string[]).concat(res.headers['set-cookie'] ?? []).find((c) => c.startsWith('ks_refresh='))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
  });

  it('rejects wrong passwords and unknown emails with the same message', async () => {
    await loginAsAdmin();
    const wrong = await api().post('/api/v1/auth/login').send({ email: ADMIN.email, password: 'WrongPassword1' });
    const unknown = await api().post('/api/v1/auth/login').send({ email: 'nobody@kickspark.test', password: 'WrongPassword1' });

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it('returns validation errors for malformed input', async () => {
    const res = await api().post('/api/v1/auth/login').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.errors.map((e: { path: string }) => e.path)).toEqual(expect.arrayContaining(['email', 'password']));
  });

  it('is not vulnerable to operator injection', async () => {
    await loginAsAdmin();
    const res = await api().post('/api/v1/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
  });
});

describe('GET /auth/me', () => {
  it('returns the profile for a valid token', async () => {
    const session = await loginAsAdmin();
    const res = await api().get('/api/v1/auth/me').set(session.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ email: ADMIN.email, name: ADMIN.name, role: 'admin' });
  });

  it('rejects missing and tampered tokens', async () => {
    const session = await loginAsAdmin();
    expect((await api().get('/api/v1/auth/me')).status).toBe(401);
    const tampered = await api().get('/api/v1/auth/me').set('Authorization', `Bearer ${session.token}x`);
    expect(tampered.status).toBe(401);
    expect(tampered.body.code).toBe('INVALID_TOKEN');
  });
});

describe('POST /auth/refresh', () => {
  it('rotates the refresh token and issues a new access token', async () => {
    const session = await loginAsAdmin();
    const res = await api().post('/api/v1/auth/refresh').set(csrfHeaders).set('Cookie', session.cookie);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    const rotated = extractRefreshCookie(res.headers['set-cookie']);
    expect(rotated).not.toBe(session.cookie);

    const me = await api().get('/api/v1/auth/me').set('Authorization', `Bearer ${res.body.data.accessToken}`);
    expect(me.status).toBe(200);
  });

  it('requires the CSRF header and an allowed origin', async () => {
    const session = await loginAsAdmin();
    const noHeader = await api().post('/api/v1/auth/refresh').set('Cookie', session.cookie);
    expect(noHeader.status).toBe(403);
    expect(noHeader.body.code).toBe('CSRF_FAILED');

    const badOrigin = await api()
      .post('/api/v1/auth/refresh')
      .set({ 'X-Requested-With': 'XMLHttpRequest', Origin: 'https://evil.example' })
      .set('Cookie', session.cookie);
    expect(badOrigin.status).toBe(403);
  });

  it('returns 401 without a refresh cookie', async () => {
    const res = await api().post('/api/v1/auth/refresh').set(csrfHeaders);
    expect(res.status).toBe(401);
  });
});

describe('POST /auth/logout', () => {
  it('revokes the session server-side so the access token stops working', async () => {
    const session = await loginAsAdmin();
    const res = await api().post('/api/v1/auth/logout').set(csrfHeaders).set('Cookie', session.cookie);
    expect(res.status).toBe(200);

    const me = await api().get('/api/v1/auth/me').set(session.auth);
    expect(me.status).toBe(401);
    expect(me.body.code).toBe('SESSION_REVOKED');

    const refresh = await api().post('/api/v1/auth/refresh').set(csrfHeaders).set('Cookie', session.cookie);
    expect(refresh.status).toBe(401);
  });
});

describe('PATCH /auth/change-password', () => {
  it('changes the password and signs out other sessions', async () => {
    const current = await loginAsAdmin();
    const otherLogin = await api().post('/api/v1/auth/login').send({ email: ADMIN.email, password: ADMIN.password });
    const otherToken = otherLogin.body.data.accessToken as string;

    const res = await api()
      .patch('/api/v1/auth/change-password')
      .set(current.auth)
      .send({ currentPassword: ADMIN.password, newPassword: 'AnotherPass123', confirmPassword: 'AnotherPass123' });
    expect(res.status).toBe(200);

    expect((await api().get('/api/v1/auth/me').set(current.auth)).status).toBe(200);
    expect((await api().get('/api/v1/auth/me').set('Authorization', `Bearer ${otherToken}`)).status).toBe(401);

    const oldLogin = await api().post('/api/v1/auth/login').send({ email: ADMIN.email, password: ADMIN.password });
    expect(oldLogin.status).toBe(401);
    const newLogin = await api().post('/api/v1/auth/login').send({ email: ADMIN.email, password: 'AnotherPass123' });
    expect(newLogin.status).toBe(200);
  });

  it('rejects an incorrect current password and weak new passwords', async () => {
    const session = await loginAsAdmin();
    const wrong = await api()
      .patch('/api/v1/auth/change-password')
      .set(session.auth)
      .send({ currentPassword: 'Nope12345678', newPassword: 'AnotherPass123', confirmPassword: 'AnotherPass123' });
    expect(wrong.status).toBe(400);

    const weak = await api()
      .patch('/api/v1/auth/change-password')
      .set(session.auth)
      .send({ currentPassword: ADMIN.password, newPassword: 'short', confirmPassword: 'short' });
    expect(weak.status).toBe(400);
    expect(weak.body.code).toBe('VALIDATION_ERROR');
  });
});
