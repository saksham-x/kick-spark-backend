import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../../config/env';
import { validate } from '../../middlewares/validate';
import { sendSuccess } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import { paginationFields } from '../../utils/pagination';
import { idParamsSchema, searchSchema } from '../../utils/validators';
import * as media from './media.service';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

// Files are buffered in memory (bounded by MAX_FILE_SIZE_MB) so their content
// can be verified before anything touches the storage provider.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxFileSizeBytes, files: 1, fields: 5, parts: 7 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new AppError(415, 'Only JPEG, PNG and WebP images are allowed', 'UNSUPPORTED_MEDIA_TYPE'));
      return;
    }
    cb(null, true);
  },
});

const listQuery = z.object({ ...paginationFields, limit: paginationFields.limit.default(24), search: searchSchema });
const altBody = z.object({ alt: z.string().trim().max(200).default('') });

export const mediaAdminRouter = Router();

mediaAdminRouter.get('/', validate({ query: listQuery }), async (req, res) => {
  const { items, meta } = await media.listMedia(req.query as unknown as z.infer<typeof listQuery>);
  sendSuccess(res, items, { meta });
});

mediaAdminRouter.post('/', upload.single('file'), validate({ body: altBody }), async (req, res) => {
  if (!req.file) throw AppError.badRequest('No file uploaded. Send the image in a "file" field.');
  const created = await media.uploadMedia({
    buffer: req.file.buffer,
    originalName: req.file.originalname,
    alt: (req.body as { alt: string }).alt,
    uploadedBy: req.user?.id,
  });
  sendSuccess(res, created, { status: 201, message: 'Image uploaded' });
});

mediaAdminRouter.patch('/:id', validate({ params: idParamsSchema, body: altBody }), async (req, res) => {
  sendSuccess(res, await media.updateMediaAlt(req.params.id as string, (req.body as { alt: string }).alt), {
    message: 'Media updated',
  });
});

mediaAdminRouter.delete('/:id', validate({ params: idParamsSchema }), async (req, res) => {
  await media.deleteMedia(req.params.id as string);
  sendSuccess(res, null, { message: 'Media deleted' });
});
