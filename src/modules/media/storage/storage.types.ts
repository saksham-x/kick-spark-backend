/**
 * Storage abstraction for uploaded media.
 *
 * To add Amazon S3, Cloudinary or another provider, implement this interface
 * and return it from `getStorageProvider()` in ./index.ts (for example based
 * on a STORAGE_PROVIDER environment variable). Nothing else needs to change:
 * the media service only talks to this interface and stores `provider`,
 * `storageKey` and `url` on each Media document.
 */
export interface StoredFile {
  /** Provider-specific identifier used later for deletion. */
  key: string;
  /** Absolute, publicly reachable URL. */
  url: string;
}

export interface StorageProvider {
  readonly name: string;
  save(file: { buffer: Buffer; filename: string; mimeType: string }): Promise<StoredFile>;
  delete(key: string): Promise<void>;
}
