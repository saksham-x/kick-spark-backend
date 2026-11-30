import bcrypt from 'bcrypt';
import { z } from 'zod';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { UserModel } from './user.model';
import type { Role } from './roles';

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/\d/, 'Password must contain a number');

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
}

export function toPublicUser(user: { _id: unknown; name: string; email: string; role: string; lastLoginAt?: Date | null; createdAt?: Date }) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role as Role,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: user.createdAt,
  };
}

/** Creates (or, with resetPassword, updates) an administrator. Used by the provisioning script and tests. */
export async function provisionAdmin(input: { name: string; email: string; password: string }, options: { resetPassword?: boolean } = {}) {
  const password = passwordSchema.parse(input.password);
  const email = z.string().trim().toLowerCase().email('Invalid email address').parse(input.email);
  const name = z.string().trim().min(1).max(100).parse(input.name);

  const existing = await UserModel.findOne({ email });
  if (existing) {
    if (!options.resetPassword) {
      throw AppError.conflict(`A user with email ${email} already exists. Use --reset-password to change it.`);
    }
    existing.passwordHash = await hashPassword(password);
    existing.passwordChangedAt = new Date();
    existing.name = name;
    existing.isActive = true;
    await existing.save();
    return { user: existing, created: false };
  }

  const user = await UserModel.create({ name, email, passwordHash: await hashPassword(password), role: 'admin' });
  return { user, created: true };
}
