import { createHash } from 'node:crypto';
import { AppError } from '../../../utils/AppError';
import type { StorageProvider, StoredFile } from './storage.types';

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

/**
 * Cloudinary signature: parameters sorted by name, joined as key=value with "&",
 * followed by the API secret, hashed with SHA-1.
 * https://cloudinary.com/documentation/authentication_signatures
 */
export function signCloudinaryParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1').update(toSign + apiSecret).digest('hex');
}

/**
 * Stores images in Cloudinary using its signed REST upload API (no SDK needed).
 * The API secret never leaves the backend.
 */
export class CloudinaryStorageProvider implements StorageProvider {
  readonly name = 'cloudinary';
  private readonly config: CloudinaryConfig;

  constructor(config: CloudinaryConfig) {
    this.config = config;
  }

  private endpoint(action: 'upload' | 'destroy') {
    return `https://api.cloudinary.com/v1_1/${encodeURIComponent(this.config.cloudName)}/image/${action}`;
  }

  private signedForm(params: Record<string, string | number>): FormData {
    const form = new FormData();
    for (const [key, value] of Object.entries(params)) form.append(key, String(value));
    form.append('api_key', this.config.apiKey);
    form.append('signature', signCloudinaryParams(params, this.config.apiSecret));
    return form;
  }

  async save(file: { buffer: Buffer; filename: string; mimeType: string }): Promise<StoredFile> {
    const params: Record<string, string | number> = {
      public_id: file.filename.replace(/\.[^.]+$/, ''),
      timestamp: Math.floor(Date.now() / 1000),
      ...(this.config.folder ? { folder: this.config.folder } : {}),
    };
    const form = this.signedForm(params);
    form.append('file', new Blob([new Uint8Array(file.buffer)], { type: file.mimeType }), file.filename);

    const res = await fetch(this.endpoint('upload'), { method: 'POST', body: form, signal: AbortSignal.timeout(60_000) });
    const body = (await res.json().catch(() => ({}))) as { public_id?: string; secure_url?: string; error?: { message?: string } };

    if (!res.ok || !body.public_id || !body.secure_url) {
      throw new AppError(502, `Image storage failed: ${body.error?.message ?? `HTTP ${res.status}`}`, 'STORAGE_ERROR');
    }
    return { key: body.public_id, url: body.secure_url };
  }

  async delete(key: string): Promise<void> {
    const params = { public_id: key, timestamp: Math.floor(Date.now() / 1000), invalidate: 'true' };
    const res = await fetch(this.endpoint('destroy'), { method: 'POST', body: this.signedForm(params), signal: AbortSignal.timeout(30_000) });
    const body = (await res.json().catch(() => ({}))) as { result?: string; error?: { message?: string } };

    // "not found" means it is already gone, which is the desired end state.
    if (!res.ok || (body.result !== 'ok' && body.result !== 'not found')) {
      throw new AppError(502, `Could not delete image from storage: ${body.error?.message ?? body.result ?? `HTTP ${res.status}`}`, 'STORAGE_ERROR');
    }
  }
}
