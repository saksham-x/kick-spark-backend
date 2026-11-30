import { env } from '../../../config/env';
import { CloudinaryStorageProvider } from './cloudinaryStorage';
import { LocalStorageProvider } from './localStorage';
import type { StorageProvider } from './storage.types';

export const localStorageProvider = new LocalStorageProvider(env.UPLOAD_DIR, env.PUBLIC_API_URL);

const cloudinaryProvider =
  env.STORAGE_PROVIDER === 'cloudinary'
    ? new CloudinaryStorageProvider({
        cloudName: env.CLOUDINARY_CLOUD_NAME,
        apiKey: env.CLOUDINARY_API_KEY,
        apiSecret: env.CLOUDINARY_API_SECRET,
        folder: env.CLOUDINARY_FOLDER,
      })
    : undefined;

/** Provider used for new uploads, chosen by STORAGE_PROVIDER. */
export function getStorageProvider(): StorageProvider {
  return cloudinaryProvider ?? localStorageProvider;
}

/** Provider that stored an existing file (files uploaded before a provider switch keep working). */
export function getStorageProviderByName(name: string): StorageProvider {
  if (name === 'cloudinary') {
    if (!cloudinaryProvider) throw new Error('This file is stored in Cloudinary, but Cloudinary is not configured');
    return cloudinaryProvider;
  }
  return localStorageProvider;
}

export type { StorageProvider, StoredFile } from './storage.types';
