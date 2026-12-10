# Tandava Leela — Phase 2 Production Setup

This project is prepared for Neon PostgreSQL, Cloudinary media storage, and Vercel environment variables. **This does not create accounts or provision credentials.** The owner must create the services and enter the private values in the provider dashboards.

## 1. Neon PostgreSQL

1. Create a PostgreSQL project in Neon.
2. Copy the pooled connection string into `DATABASE_URL`.
3. Copy the direct (non-pooled) connection string into `DIRECT_URL`.
4. Keep `sslmode=require` in both connection strings.
5. Do not commit either connection string.

The Prisma datasource uses `DATABASE_URL` for runtime queries and `DIRECT_URL` for migration operations.

## 2. Cloudinary

1. Create a Cloudinary account and open its API credentials.
2. Copy the cloud name, API key, and API secret into the matching variables in `.env`.
3. The media upload endpoint is admin-only and uploads images/videos to the `tandava-leela` folder.
4. Accepted MIME types: JPEG, PNG, WebP, GIF, MP4, WebM. Maximum file size: 20 MB.
5. Keep `CLOUDINARY_API_SECRET` private. Never expose it in client-side code or commit it.

## 3. Generate AUTH_SECRET

Run locally:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set the resulting value as `AUTH_SECRET`. Use a different secret for production and do not share it.

## 4. Local setup

Copy `.env.example` to `.env`, fill in the real values, then run:

```powershell
npm install
npx prisma generate
npx prisma migrate deploy
npx tsc --noEmit
npm run lint
npm run build
```

For a brand-new empty production database, review the migration SQL and schema before applying migrations. Do not run `prisma db push` against a database containing data.

## 5. Vercel environment variables

In Vercel: Project → Settings → Environment Variables, add all six variables:
- `DATABASE_URL`
- `DIRECT_URL`
- `AUTH_SECRET`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Add them to Production (and Preview only if Preview uses a separate non-production database and secrets). Redeploy after changing environment variables.

For Vercel build, use `npm run build`. Ensure the project root is the directory containing `package.json` and `prisma/schema.prisma`.

## 6. Required production verification

After deployment, verify:
- Admin login and logout; inactive users cannot access protected APIs.
- Student and parent sessions cannot access admin APIs.
- A parent can only view their linked student(s).
- QR tokens do not expose personal data.
- QR attendance rejects unknown tokens and duplicate attendance.
- Admin image and video upload returns a Cloudinary HTTPS URL.
- Uploaded media visibility follows the intended student/parent authorization.
- Password change invalidates or appropriately rotates sessions.
- No secret is present in Git history or client bundles.

## Important limitations / checks still required

- This setup does not provision Neon, Cloudinary, or Vercel accounts and does not contain live credentials.
- Review the existing API authorization and media retrieval paths before launch; this setup only replaces the upload storage implementation.
- The Cloudinary upload route stores media in Cloudinary but does not itself create a `MediaAsset` database record. Confirm the existing admin UI/API persists the returned URL and metadata.
- Do not deploy until lint, TypeScript, production build, database migration, and role-based functional tests pass.
