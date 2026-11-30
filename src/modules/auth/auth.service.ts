import bcrypt from 'bcrypt';
import { Types } from 'mongoose';
import { AppError } from '../../utils/AppError';
import { UserModel } from '../users/user.model';
import { hashPassword, toPublicUser } from '../users/users.service';
import type { Role } from '../users/roles';
import { SessionModel } from './session.model';
import {
  accessTokenTtlMs,
  hashToken,
  refreshTokenTtlMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from './tokens';
import type { ChangePasswordInput, LoginInput } from './auth.validation';

/** Window in which a just-rotated refresh token is not treated as reuse (parallel tabs). */
const ROTATION_GRACE_MS = 30_000;

// Compared against when the email is unknown, so response timing does not reveal which accounts exist.
let dummyHashPromise: Promise<string> | undefined;
function dummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword('timing-equalisation-placeholder');
  return dummyHashPromise;
}

interface ClientMeta {
  ip?: string;
  userAgent?: string;
}

export interface IssuedTokens {
  accessToken: string;
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

function issueTokens(userId: string, role: Role, sessionId: string): IssuedTokens {
  return {
    accessToken: signAccessToken({ sub: userId, sid: sessionId, role }),
    accessTokenExpiresIn: Math.floor(accessTokenTtlMs / 1000),
    refreshToken: signRefreshToken(userId, sessionId),
    refreshTokenExpiresAt: new Date(Date.now() + refreshTokenTtlMs),
  };
}

export async function login(input: LoginInput, meta: ClientMeta) {
  const user = await UserModel.findOne({ email: input.email }).select('+passwordHash');
  const passwordOk = await bcrypt.compare(input.password, user?.passwordHash ?? (await dummyHash()));

  if (!user || !passwordOk) throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  if (!user.isActive) throw AppError.forbidden('This account has been disabled', 'ACCOUNT_DISABLED');

  const sessionId = new Types.ObjectId();
  const tokens = issueTokens(user.id, user.role, sessionId.toString());

  await SessionModel.create({
    _id: sessionId,
    user: user._id,
    tokenHash: hashToken(tokens.refreshToken),
    expiresAt: tokens.refreshTokenExpiresAt,
    ip: meta.ip,
    userAgent: meta.userAgent?.slice(0, 512),
    lastUsedAt: new Date(),
  });

  user.lastLoginAt = new Date();
  await user.save();

  return { tokens, user: toPublicUser(user) };
}

export async function refresh(refreshToken: string, meta: ClientMeta) {
  const payload = verifyRefreshToken(refreshToken);
  const session = await SessionModel.findById(payload.sid);

  if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now()) {
    throw AppError.unauthorized('Session expired. Please sign in again.', 'SESSION_EXPIRED');
  }
  if (String(session.user) !== payload.sub) {
    throw AppError.unauthorized('Invalid refresh token', 'INVALID_TOKEN');
  }

  const presentedHash = hashToken(refreshToken);
  if (presentedHash !== session.tokenHash) {
    const isRecentRotation =
      presentedHash === session.previousTokenHash &&
      session.rotatedAt !== undefined &&
      session.rotatedAt !== null &&
      Date.now() - session.rotatedAt.getTime() < ROTATION_GRACE_MS;

    if (isRecentRotation) {
      // Another tab rotated this token a moment ago; the browser already holds the new cookie.
      throw AppError.unauthorized('Refresh token was just rotated. Retry the request.', 'REFRESH_RACE');
    }

    session.revokedAt = new Date();
    session.revokedReason = 'reuse_detected';
    await session.save();
    throw AppError.unauthorized('Session revoked. Please sign in again.', 'SESSION_REVOKED');
  }

  const user = await UserModel.findById(payload.sub);
  if (!user || !user.isActive) throw AppError.unauthorized('Account unavailable', 'ACCOUNT_DISABLED');

  const tokens = issueTokens(user.id, user.role, session.id);
  session.previousTokenHash = session.tokenHash;
  session.tokenHash = hashToken(tokens.refreshToken);
  session.rotatedAt = new Date();
  session.expiresAt = tokens.refreshTokenExpiresAt;
  session.lastUsedAt = new Date();
  if (meta.ip) session.ip = meta.ip;
  await session.save();

  return { tokens, user: toPublicUser(user) };
}

export async function logout(refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) return;
  try {
    const payload = verifyRefreshToken(refreshToken, { ignoreExpiration: true });
    await SessionModel.updateOne(
      { _id: payload.sid, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date(), revokedReason: 'logout' } },
    );
  } catch {
    // An invalid token has nothing to revoke; the cookie is cleared regardless.
  }
}

export async function getProfile(userId: string) {
  const user = await UserModel.findById(userId);
  if (!user) throw AppError.notFound('User not found');
  return toPublicUser(user);
}

export async function changePassword(userId: string, currentSessionId: string, input: ChangePasswordInput) {
  const user = await UserModel.findById(userId).select('+passwordHash');
  if (!user) throw AppError.notFound('User not found');

  const ok = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!ok) {
    throw new AppError(400, 'Current password is incorrect', 'INVALID_PASSWORD', [
      { path: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  }

  user.passwordHash = await hashPassword(input.newPassword);
  user.passwordChangedAt = new Date();
  await user.save();

  // Sign out every other device; the current session stays valid.
  await SessionModel.updateMany(
    { user: user._id, _id: { $ne: currentSessionId }, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date(), revokedReason: 'password_changed' } },
  );
}
