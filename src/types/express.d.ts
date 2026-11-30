import type { Role } from '../modules/users/roles';

declare global {
  namespace Express {
    interface AuthUser {
      id: string;
      email: string;
      name: string;
      role: Role;
    }
    interface Request {
      user?: AuthUser;
      sessionId?: string;
    }
  }
}

export {};
