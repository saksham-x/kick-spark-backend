import type { RequestHandler } from 'express';

/**
 * Defence-in-depth against NoSQL operator injection: removes any key that
 * starts with "$" or contains "." from body and params. (Zod validation
 * already restricts shapes; this guards anything that slips past.)
 */
function scrub(value: unknown, depth = 0): unknown {
  if (depth > 20 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => scrub(item, depth + 1));
  const clean: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor') continue;
    clean[key] = scrub(inner, depth + 1);
  }
  return clean;
}

export const sanitizeRequest: RequestHandler = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') req.body = scrub(req.body);
  if (req.params) req.params = scrub(req.params) as typeof req.params;
  next();
};
