// Runs before every test file, before any application module is imported.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST ?? 'mongodb://127.0.0.1:27017/kickspark_test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-that-is-long-enough-123456';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-that-is-long-enough-654321';
process.env.JWT_ACCESS_EXPIRY = '15m';
process.env.JWT_REFRESH_EXPIRY = '7d';
process.env.FRONTEND_URL = 'http://localhost:3000';
process.env.ADMIN_URL = 'http://localhost:3001';
process.env.PUBLIC_API_URL = 'http://localhost:5000';
process.env.UPLOAD_DIR = 'tests/.tmp-uploads';
process.env.MAX_FILE_SIZE_MB = '1';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.ENABLE_API_DOCS = 'false';
process.env.COOKIE_SECURE = 'false';
// Tests never call Cloudinary, even if the developer's .env enables it.
process.env.STORAGE_PROVIDER = 'local';

const dbName = new URL(process.env.MONGODB_URI).pathname.slice(1);
if (!dbName.includes('test')) {
  throw new Error(`Refusing to run tests against database "${dbName}". The test database name must contain "test".`);
}
