import type { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env';
import { sendSuccess } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import * as authService from './auth.service';
import type { IssuedTokens } from './auth.service';
import type { ChangePasswordInput, LoginInput } from './auth.validation';

export const REFRESH_COOKIE = 'ks_refresh';

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.COOKIE_SAMESITE,
    path: '/api/v1/auth',
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

function setRefreshCookie(res: Response, tokens: IssuedTokens) {
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, { ...cookieOptions(), expires: tokens.refreshTokenExpiresAt });
}

function clientMeta(req: Request) {
  return { ip: req.ip, userAgent: req.get('user-agent') };
}

function readRefreshCookie(req: Request): string | undefined {
  const value: unknown = req.cookies?.[REFRESH_COOKIE];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function noStore(res: Response) {
  res.set('Cache-Control', 'no-store');
}

export async function login(req: Request, res: Response) {
  const { tokens, user } = await authService.login(req.body as LoginInput, clientMeta(req));
  setRefreshCookie(res, tokens);
  noStore(res);
  sendSuccess(res, { accessToken: tokens.accessToken, expiresIn: tokens.accessTokenExpiresIn, user }, { message: 'Signed in successfully' });
}

export async function refresh(req: Request, res: Response) {
  const token = readRefreshCookie(req);
  if (!token) throw AppError.unauthorized('No active session', 'NO_SESSION');

  try {
    const { tokens, user } = await authService.refresh(token, clientMeta(req));
    setRefreshCookie(res, tokens);
    noStore(res);
    sendSuccess(res, { accessToken: tokens.accessToken, expiresIn: tokens.accessTokenExpiresIn, user }, { message: 'Session refreshed' });
  } catch (err) {
    if (!(err instanceof AppError && err.code === 'REFRESH_RACE')) res.clearCookie(REFRESH_COOKIE, cookieOptions());
    throw err;
  }
}

export async function logout(req: Request, res: Response) {
  await authService.logout(readRefreshCookie(req));
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  sendSuccess(res, null, { message: 'Signed out successfully' });
}

export async function me(req: Request, res: Response) {
  const user = await authService.getProfile(req.user!.id);
  noStore(res);
  sendSuccess(res, user);
}

export async function changePassword(req: Request, res: Response) {
  await authService.changePassword(req.user!.id, req.sessionId!, req.body as ChangePasswordInput);
  sendSuccess(res, null, { message: 'Password updated. Other sessions have been signed out.' });
}
