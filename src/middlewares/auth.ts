import type { RequestHandler } from 'express';
import { SessionModel } from '../modules/auth/session.model';
import { verifyAccessToken } from '../modules/auth/tokens';
import { UserModel } from '../modules/users/user.model';
import { roleHasPermission, type Permission, type Role } from '../modules/users/roles';
import { AppError } from '../utils/AppError';

/**
 * Verifies the bearer access token, then confirms the session has not been
 * revoked and the account is still active, so logout and password changes
 * take effect immediately rather than when the access token expires.
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const header = req.get('authorization');
  if (!header?.startsWith('Bearer ')) throw AppError.unauthorized('Authentication required');

  const payload = verifyAccessToken(header.slice(7).trim());

  const [session, user] = await Promise.all([
    SessionModel.findById(payload.sid).select('revokedAt expiresAt user').lean(),
    UserModel.findById(payload.sub).select('name email role isActive').lean(),
  ]);

  if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now() || String(session.user) !== payload.sub) {
    throw AppError.unauthorized('Session is no longer valid', 'SESSION_REVOKED');
  }
  if (!user || !user.isActive) throw AppError.unauthorized('Account unavailable', 'ACCOUNT_DISABLED');

  req.user = { id: String(user._id), email: user.email, name: user.name, role: user.role };
  req.sessionId = payload.sid;
  next();
};

export const authorize =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.includes(req.user.role)) throw AppError.forbidden();
    next();
  };

export const requirePermission =
  (permission: Permission): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roleHasPermission(req.user.role, permission)) throw AppError.forbidden();
    next();
  };
