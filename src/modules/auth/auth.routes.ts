import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { csrfProtection } from '../../middlewares/csrf';
import { authLimiter, loginLimiter } from '../../middlewares/rateLimiters';
import { validate } from '../../middlewares/validate';
import * as controller from './auth.controller';
import { changePasswordSchema, loginSchema } from './auth.validation';

export const authRouter = Router();

authRouter.use(authLimiter);

authRouter.post('/login', loginLimiter, validate({ body: loginSchema }), controller.login);
authRouter.post('/refresh', csrfProtection, controller.refresh);
authRouter.post('/logout', csrfProtection, controller.logout);
authRouter.get('/me', authenticate, controller.me);
authRouter.patch('/change-password', authenticate, validate({ body: changePasswordSchema }), controller.changePassword);
