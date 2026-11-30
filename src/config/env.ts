import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Load this project's own .env explicitly. (`dotenv/config` would honour a
// machine-wide DOTENV_CONFIG_PATH and could silently read another project's file.)
// Variables already present in the environment always take precedence.
dotenv.config({ path: path.resolve(process.cwd(), '.env'), quiet: true });

const booleanish = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((value) => (value === undefined || value === '' ? undefined : value === 'true' || value === '1'));

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),

    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
    JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
    JWT_ACCESS_EXPIRY: z.string().default('15m'),
    JWT_REFRESH_EXPIRY: z.string().default('7d'),

    FRONTEND_URL: z.string().url(),
    ADMIN_URL: z.string().url(),
    PUBLIC_API_URL: z.string().url(),
    CORS_EXTRA_ORIGINS: z.string().optional().default(''),

    UPLOAD_DIR: z.string().min(1).default('uploads'),
    MAX_FILE_SIZE_MB: z.coerce.number().positive().max(50).default(5),

    COOKIE_SECURE: booleanish,
    COOKIE_SAMESITE: z.enum(['strict', 'lax', 'none']).default('strict'),
    COOKIE_DOMAIN: z
      .string()
      .optional()
      .transform((v) => (v ? v : undefined)),

    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    ENABLE_API_DOCS: booleanish,
    BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),

    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    CONTACT_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),
    API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(1000),

    STORAGE_PROVIDER: z.enum(['local', 'cloudinary']).default('local'),
    CLOUDINARY_CLOUD_NAME: z.string().trim().optional().default(''),
    CLOUDINARY_API_KEY: z.string().trim().optional().default(''),
    CLOUDINARY_API_SECRET: z.string().trim().optional().default(''),
    CLOUDINARY_FOLDER: z.string().trim().regex(/^[\w/-]*$/, 'Use letters, numbers, -, _ and /').optional().default('kickspark'),
  })
  .refine((v) => v.JWT_ACCESS_SECRET !== v.JWT_REFRESH_SECRET, {
    message: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different',
    path: ['JWT_REFRESH_SECRET'],
  })
  .refine(
    (v) => v.STORAGE_PROVIDER !== 'cloudinary' || (v.CLOUDINARY_CLOUD_NAME && v.CLOUDINARY_API_KEY && v.CLOUDINARY_API_SECRET),
    {
      message: 'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required when STORAGE_PROVIDER=cloudinary',
      path: ['STORAGE_PROVIDER'],
    },
  );

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

const raw = parsed.data;
const isProduction = raw.NODE_ENV === 'production';

const stripSlash = (url: string) => url.replace(/\/+$/, '');

export const env = {
  ...raw,
  FRONTEND_URL: stripSlash(raw.FRONTEND_URL),
  ADMIN_URL: stripSlash(raw.ADMIN_URL),
  PUBLIC_API_URL: stripSlash(raw.PUBLIC_API_URL),
  isProduction,
  isTest: raw.NODE_ENV === 'test',
  cookieSecure: raw.COOKIE_SECURE ?? isProduction,
  apiDocsEnabled: raw.ENABLE_API_DOCS ?? !isProduction,
  maxFileSizeBytes: Math.round(raw.MAX_FILE_SIZE_MB * 1024 * 1024),
  allowedOrigins: [
    stripSlash(raw.FRONTEND_URL),
    stripSlash(raw.ADMIN_URL),
    ...raw.CORS_EXTRA_ORIGINS.split(',')
      .map((o) => stripSlash(o.trim()))
      .filter(Boolean),
  ],
} as const;

if (env.COOKIE_SAMESITE === 'none' && !env.cookieSecure) {
  throw new Error('COOKIE_SAMESITE=none requires COOKIE_SECURE=true');
}

export type Env = typeof env;
