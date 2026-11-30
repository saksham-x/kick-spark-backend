import { env } from '../../../config/env';
import { LocalStorageProvider } from './localStorage';
import type { StorageProvider } from './storage.types';

export const localStorageProvider = new LocalStorageProvider(env.UPLOAD_DIR, env.PUBLIC_API_URL);

/** Single switch-point for the active storage provider. */
export function getStorageProvider(): StorageProvider {
  return localStorageProvider;
}

export type { StorageProvider, StoredFile } from './storage.types';
