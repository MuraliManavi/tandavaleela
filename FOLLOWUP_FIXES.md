# Tandava Leela - follow-up build fixes

Applied based on the 2026-12-09 PowerShell test log.

## Fixes
1. Removed `export const runtime = "nodejs"` from `src/app/api/media/upload/route.ts`.
   The project enables `cacheComponents: true`, and Next.js rejects a route-segment `runtime` override with Cache Components enabled. Node.js is the default runtime for this route.
2. Deferred the admin page's browser-local date initialization with a zero-delay browser timer in `src/app/admin/page.tsx`. This avoids reading the current date during prerender and avoids synchronous setState calls in the effect body.
3. Aligned ESLint with the supported peer range reported by npm: `eslint` is now `^9.39.5`.
4. Aligned `eslint-config-next` with the project's installed Next.js version: `16.4.6`.
5. Set `turbopack.root` to the project working directory to prevent Next.js from treating the parent user directory as the application root.

## Verify on Windows
From the extracted project directory:

```powershell
npm install
npx prisma generate
npx tsc --noEmit
npm run lint
npm run build
```

`npm install` will refresh `package-lock.json` to match the corrected `package.json`.

## Still requires environment-side verification
- Run `npm audit` and inspect the four high-severity advisories from the previous install output. Do not use `npm audit fix --force` blindly; it may introduce breaking dependency upgrades.
- Verify the actual Neon `DATABASE_URL` and `DIRECT_URL` and run `npx prisma migrate deploy` against the intended production database.
- Test Cloudinary uploads with valid credentials.
- Test admin/student/parent role access and media privacy against a real database.

This archive does not include `.env`, `node_modules`, `.next`, or `.git`.
