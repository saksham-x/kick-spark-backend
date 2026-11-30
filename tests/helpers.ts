import { rm } from 'node:fs/promises';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app';
import { provisionAdmin } from '../src/modules/users/users.service';

export const app = createApp();
export const api = () => request(app);

export const ADMIN = { name: 'Test Admin', email: 'admin@kickspark.test', password: 'Sup3rSecurePass' };

export async function connectTestDb() {
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(process.env.MONGODB_URI as string, { serverSelectionTimeoutMS: 5000 });
  }
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));
}

export async function resetDb() {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export async function closeTestDb() {
  await rm(process.env.UPLOAD_DIR as string, { recursive: true, force: true });
  await mongoose.disconnect();
}

export interface Session {
  token: string;
  cookie: string;
  auth: { Authorization: string };
}

export function extractRefreshCookie(setCookie: string | string[] | undefined): string {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
  const cookie = list.find((c) => c.startsWith('ks_refresh='));
  if (!cookie) throw new Error('No refresh cookie set');
  return cookie.split(';')[0]!;
}

export async function loginAsAdmin(): Promise<Session> {
  await provisionAdmin(ADMIN, { resetPassword: true });
  const res = await api().post('/api/v1/auth/login').send({ email: ADMIN.email, password: ADMIN.password });
  if (res.status !== 200) throw new Error(`Login failed: ${res.status} ${JSON.stringify(res.body)}`);
  const token = res.body.data.accessToken as string;
  return { token, cookie: extractRefreshCookie(res.headers['set-cookie']), auth: { Authorization: `Bearer ${token}` } };
}

/** Headers the admin SPA sends on cookie-authenticated requests (CSRF defence). */
export const csrfHeaders = { 'X-Requested-With': 'XMLHttpRequest', Origin: 'http://localhost:3001' };
