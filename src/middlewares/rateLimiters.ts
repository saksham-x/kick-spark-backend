import type { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

function limiter(options: { windowMs: number; limit: number; message: string; skipSuccessfulRequests?: boolean }) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: options.skipSuccessfulRequests ?? false,
    // Rate limits are exercised explicitly in tests via RATE_LIMIT_IN_TESTS.
    skip: () => env.isTest && process.env.RATE_LIMIT_IN_TESTS !== 'true',
    handler: (_req, res) => {
      res.status(429).json({ success: false, message: options.message, code: 'RATE_LIMITED' });
    },
  });
}

export const apiLimiter: RequestHandler = limiter({
  windowMs: 15 * 60 * 1000,
  limit: env.API_RATE_LIMIT_MAX,
  message: 'Too many requests. Please try again later.',
});

export const loginLimiter: RequestHandler = limiter({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT_MAX,
  skipSuccessfulRequests: true,
  message: 'Too many login attempts. Please try again in 15 minutes.',
});

export const authLimiter: RequestHandler = limiter({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT_MAX * 10,
  message: 'Too many authentication requests. Please try again later.',
});

export const contactLimiter: RequestHandler = limiter({
  windowMs: 60 * 60 * 1000,
  limit: env.CONTACT_RATE_LIMIT_MAX,
  message: 'Too many enquiries from this address. Please try again later.',
});
