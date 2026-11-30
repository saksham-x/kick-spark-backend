import type { RequestHandler } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

function originOf(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

/**
 * CSRF protection for endpoints authenticated by the refresh-token cookie
 * (refresh, logout). Every other admin endpoint uses a bearer token held in
 * memory, which browsers never attach automatically.
 *
 * Defences (OWASP "custom request header" + "verify origin"):
 *  1. A custom X-Requested-With header is required. Cross-origin pages cannot
 *     set it without a CORS preflight, which our origin allowlist rejects.
 *  2. The Origin (or Referer) must be on the allowlist. In production a
 *     request without either header is rejected.
 *  3. The cookie itself is HttpOnly and SameSite (strict by default).
 */
export const csrfProtection: RequestHandler = (req, _res, next) => {
  if (req.get('x-requested-with') !== 'XMLHttpRequest') {
    throw AppError.forbidden('Missing CSRF protection header', 'CSRF_FAILED');
  }

  const origin = originOf(req.get('origin')) ?? originOf(req.get('referer'));
  if (origin) {
    if (!env.allowedOrigins.includes(origin)) {
      throw AppError.forbidden('Request origin is not allowed', 'CSRF_FAILED');
    }
  } else if (env.isProduction) {
    throw AppError.forbidden('Request origin could not be verified', 'CSRF_FAILED');
  }

  next();
};
