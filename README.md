# KickSpark API (backend)

REST API and CMS backend for the KickSpark Technologies website. Express 5, TypeScript (strict), MongoDB with Mongoose, JWT authentication, Zod validation, Multer uploads, Pino logging and Swagger docs.

This project is independent: it has its own dependencies and configuration, and it is the only application that connects to MongoDB.

## Commands

| Command | Description |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Start with hot reload (`tsx watch`) on `PORT` (default 5000) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server (`dist/src/server.js`) |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` (includes tests and scripts) |
| `npm test` | Vitest + Supertest against the **test** database |
| `npm run seed` | Insert editable sample content (idempotent; never creates users) |
| `npm run create-admin` | Provision an administrator (interactive or from env vars) |
| `npm run seed:prod` / `npm run create-admin:prod` | Same, using the compiled scripts (no dev dependencies needed) |

## Setup

```bash
cp .env.example .env
# Fill in JWT_ACCESS_SECRET and JWT_REFRESH_SECRET (min 32 chars, must differ):
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
npm install
npm run seed
npm run create-admin
npm run dev
```

The environment is validated at startup. Invalid or missing values stop the process with a clear list of problems.

### Initial administrator

There is no public registration and **no default credentials**.

```bash
# Interactive (password input hidden):
npm run create-admin

# Non-interactive (e.g. provisioning scripts). Avoid leaving the password in shell history:
ADMIN_NAME="Jane Doe" ADMIN_EMAIL=jane@yourcompany.com ADMIN_PASSWORD='…' npm run create-admin

# Reset an existing administrator's password:
npm run create-admin -- --reset-password
```

Passwords need at least 10 characters with uppercase, lowercase and a number.

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `production` or `test` |
| `PORT` | `5000` | HTTP port |
| `MONGODB_URI` | (required) | MongoDB connection string |
| `MONGODB_URI_TEST` | `mongodb://127.0.0.1:27017/kickspark_test` | Used by `npm test`; the DB name must contain `test` |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | (required) | ≥ 32 characters, different from each other |
| `JWT_ACCESS_EXPIRY` / `JWT_REFRESH_EXPIRY` | `15m` / `7d` | Durations: `s`, `m`, `h`, `d` |
| `FRONTEND_URL` / `ADMIN_URL` | (required) | Allowed browser origins (CORS and CSRF origin check) |
| `CORS_EXTRA_ORIGINS` | (empty) | Extra comma-separated origins |
| `PUBLIC_API_URL` | (required) | Public base URL of the API; used to build media URLs |
| `UPLOAD_DIR` | `uploads` | Local media directory (must be persistent in production) |
| `MAX_FILE_SIZE_MB` | `5` | Upload size limit |
| `COOKIE_SECURE` | `true` in production | `Secure` flag on the refresh cookie |
| `COOKIE_SAMESITE` | `strict` | `strict`, `lax` or `none` (`none` requires secure cookies) |
| `COOKIE_DOMAIN` | (unset) | Optional cookie domain |
| `TRUST_PROXY` | `0` | Reverse-proxy hops to trust (`1` behind Nginx) |
| `LOG_LEVEL` | `info` | Pino level |
| `ENABLE_API_DOCS` | `true` outside production | Serve Swagger UI at `/api/docs` |
| `BCRYPT_SALT_ROUNDS` | `12` | bcrypt cost |
| `AUTH_RATE_LIMIT_MAX` | `10` | Failed logins per 15 minutes per IP |
| `CONTACT_RATE_LIMIT_MAX` | `5` | Enquiries per hour per IP |
| `API_RATE_LIMIT_MAX` | `1000` | Requests per 15 minutes per IP |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | (unset) | Optional input for `create-admin` |

## Project structure

```
src/
├── config/        env validation, logger, database, OpenAPI spec
├── middlewares/   auth (authenticate/authorize), validate (Zod), csrf, rate limiters, request sanitiser, error handler
├── modules/       one folder per feature: *.model.ts, *.validation.ts, *.service.ts, *.controller.ts, *.routes.ts
│   ├── auth/      login, refresh rotation, logout, me, change password, sessions
│   ├── users/     user model, roles/permissions, admin provisioning
│   ├── about/ services/ team/ blog/ faq/ contact/
│   ├── media/     uploads, image inspection, storage providers (local; interface for S3/Cloudinary)
│   ├── dashboard/ statistics
│   └── public/    public aggregate routes (home, sitemap) + mounting of public module routers
├── routes/        /api/v1 router (public, auth, admin)
├── utils/         AppError, responses, pagination, slugs, sanitisation, validators
├── types/         Express request augmentation
├── app.ts         Express app factory
└── server.ts      bootstrap + graceful shutdown
scripts/           seed.ts, seed-data.ts, create-admin.ts
tests/             Vitest + Supertest suites
```

## Authentication design

- `POST /auth/login` returns a short-lived **access token** (JSON) and sets a **refresh token** in an `HttpOnly`, `SameSite=Strict` (configurable), `Secure` (production) cookie scoped to `/api/v1/auth`.
- Access tokens are sent as `Authorization: Bearer …`. Each request also checks the server-side session and user status, so logout, password changes and revocation take effect immediately.
- `POST /auth/refresh` **rotates** the refresh token. Presenting an old token outside a 30-second grace window (for parallel tabs) is treated as token theft and revokes the session.
- Cookie-authenticated endpoints (`refresh`, `logout`) require `X-Requested-With: XMLHttpRequest` and an allow-listed `Origin`/`Referer` (CSRF defence).
- Roles live in `src/modules/users/roles.ts` with a permission map ready for new roles.

## Media

`POST /admin/media` (multipart field `file`, optional `alt`) accepts JPEG, PNG and WebP. The type is detected from the file's **magic bytes**, not the client's declared type. Files get random server-generated names, are written with path-traversal checks and are served from `/uploads` with `nosniff`. Deleting media that is still referenced by a service, team member, blog post (image or body) or the About page returns `409` with the list of references.

Two providers are built in, selected with `STORAGE_PROVIDER`:

- `local` (default): files are written to `UPLOAD_DIR` and served from `/uploads`.
- `cloudinary`: files go to Cloudinary through its signed upload API, using `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` and an optional `CLOUDINARY_FOLDER` (default `kickspark`). Use this on hosts with temporary disks such as Render. Each media record remembers its provider, so files uploaded before a switch can still be deleted.

To add another provider, implement `StorageProvider` (`src/modules/media/storage/storage.types.ts`) and return it from `getStorageProvider()`.

## Testing

Tests run against `MONGODB_URI_TEST` (default `kickspark_test`) and refuse to run if the database name does not contain `test`. They cover authentication (login, refresh rotation, CSRF, logout and revocation, password change), protected routes, CRUD for every module, public visibility rules, validation errors, duplicate slugs, pagination, search, XSS sanitisation, honeypot and rate limiting, and media upload validation and reference protection.

```bash
npm test
```
