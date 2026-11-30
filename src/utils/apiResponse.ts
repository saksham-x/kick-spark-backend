import type { Response } from 'express';
import type { PaginationMeta } from './pagination';

interface SuccessOptions {
  status?: number;
  message?: string;
  meta?: PaginationMeta;
}

export function sendSuccess<T>(res: Response, data: T, options: SuccessOptions = {}): Response {
  return res.status(options.status ?? 200).json({
    success: true,
    message: options.message ?? 'Operation completed successfully',
    data,
    ...(options.meta ? { meta: options.meta } : {}),
  });
}
