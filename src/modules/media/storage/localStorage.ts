import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '../../../utils/AppError';
import type { StorageProvider, StoredFile } from './storage.types';

const SAFE_FILENAME = /^[a-z0-9][a-z0-9-]{0,120}\.(jpg|png|webp)$/;

/**
 * Stores files on the local filesystem. Production deployments must mount
 * UPLOAD_DIR on persistent storage (it is not part of the build output).
 */
export class LocalStorageProvider implements StorageProvider {
  readonly name = 'local';
  readonly root: string;
  private readonly publicBaseUrl: string;

  constructor(directory: string, publicBaseUrl: string) {
    this.root = path.resolve(directory);
    this.publicBaseUrl = publicBaseUrl.replace(/\/+$/, '');
  }

  /** Resolves a key to an absolute path and rejects anything that could escape the upload root. */
  private resolveSafe(key: string): string {
    if (!SAFE_FILENAME.test(key)) throw AppError.badRequest('Invalid file key');
    const fullPath = path.resolve(this.root, key);
    if (path.dirname(fullPath) !== this.root) throw AppError.badRequest('Invalid file path');
    return fullPath;
  }

  async ensureRoot(): Promise<void> {
    await mkdir(this.root, { recursive: true });
  }

  async save(file: { buffer: Buffer; filename: string }): Promise<StoredFile> {
    await this.ensureRoot();
    const fullPath = this.resolveSafe(file.filename);
    await writeFile(fullPath, file.buffer, { flag: 'wx' });
    return { key: file.filename, url: `${this.publicBaseUrl}/uploads/${file.filename}` };
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(this.resolveSafe(key));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
  }
}
