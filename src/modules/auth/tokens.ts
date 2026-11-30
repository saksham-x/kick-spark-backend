import { createHash, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { parseDurationMs } from '../../utils/duration';
import type { Role } from '../users/roles';

const ISSUER = 'kickspark-api';
const ACCESS_AUDIENCE = 'kickspark-admin';
const REFRESH_AUDIENCE = 'kickspark-refresh';

export const accessTokenTtlMs = parseDurationMs(env.JWT_ACCESS_EXPIRY);
export const refreshTokenTtlMs = parseDurationMs(env.JWT_REFRESH_EXPIRY);

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  role: Role;
}

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
  jti: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign({ sid: payload.sid, role: payload.role }, env.JWT_ACCESS_SECRET, {
    subject: payload.sub,
    issuer: ISSUER,
    audience: ACCESS_AUDIENCE,
    expiresIn: Math.floor(accessTokenTtlMs / 1000),
    algorithm: 'HS256',
  });
}

export function signRefreshToken(userId: string, sessionId: string): string {
  return jwt.sign({ sid: sessionId }, env.JWT_REFRESH_SECRET, {
    subject: userId,
    issuer: ISSUER,
    audience: REFRESH_AUDIENCE,
    jwtid: randomUUID(),
    expiresIn: Math.floor(refreshTokenTtlMs / 1000),
    algorithm: 'HS256',
  });
}

function asPayload(decoded: string | jwt.JwtPayload): jwt.JwtPayload {
  if (typeof decoded === 'string' || !decoded.sub || typeof decoded.sid !== 'string') {
    throw AppError.unauthorized('Invalid token', 'INVALID_TOKEN');
  }
  return decoded;
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = asPayload(
      jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: ISSUER, audience: ACCESS_AUDIENCE, algorithms: ['HS256'] }),
    );
    return { sub: decoded.sub as string, sid: decoded.sid as string, role: decoded.role as Role };
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) throw AppError.unauthorized('Access token expired', 'TOKEN_EXPIRED');
    if (err instanceof AppError) throw err;
    throw AppError.unauthorized('Invalid access token', 'INVALID_TOKEN');
  }
}

export function verifyRefreshToken(token: string, options: { ignoreExpiration?: boolean } = {}): RefreshTokenPayload {
  try {
    const decoded = asPayload(
      jwt.verify(token, env.JWT_REFRESH_SECRET, {
        issuer: ISSUER,
        audience: REFRESH_AUDIENCE,
        algorithms: ['HS256'],
        ignoreExpiration: options.ignoreExpiration ?? false,
      }),
    );
    return { sub: decoded.sub as string, sid: decoded.sid as string, jti: String(decoded.jti ?? '') };
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) throw AppError.unauthorized('Session expired', 'SESSION_EXPIRED');
    if (err instanceof AppError) throw err;
    throw AppError.unauthorized('Invalid refresh token', 'INVALID_TOKEN');
  }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
