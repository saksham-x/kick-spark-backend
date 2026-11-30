import { Router } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { getDashboardStats } from './dashboard.service';

export const dashboardAdminRouter = Router();

dashboardAdminRouter.get('/', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  sendSuccess(res, await getDashboardStats());
});
