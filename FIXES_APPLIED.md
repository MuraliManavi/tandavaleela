# Tandava Leela source fixes

Changes applied to the supplied source archive:

- Replaced the supported dance-style value `Kuchipudi` with `kuchipudi` throughout application source, API validation, and seed data. The supported values are now kuchipudi and Western Dance.
- Updated the homepage image reference to use the existing `tandava-dancers.webp` asset rather than the old Kuchipudi asset.
- Removed the build-time current-date reads from Admin component state initialization. Date defaults are now hydrated after mount; form-opening handlers compute dates at interaction time.
- Rebuilt `src/app/api/data/[resource]/[id]/route.ts` as an actual record endpoint with ID-based GET, PATCH, and DELETE handlers, admin authorization, origin checks for mutations, field validation, relationship handling, and safe parent deletion checks.
- Changed Student and Parent gallery loading to read authorized, published media from `/api/data/media` instead of relying on browser localStorage. This connects those portals to the database-backed Cloudinary media records.
- Added `.env.example` with the exact environment variable names used by the project. It contains placeholders only, not credentials.

Important verification limits:
- Dependencies could not be installed in this environment, so TypeScript, ESLint, Prisma generation, and production build have NOT been run on this modified archive.
- No live Neon or Cloudinary credentials were available; remote database migrations, uploads, and role-based end-to-end behavior remain unverified.
- Existing database rows that contain the old dance-style string need a controlled data migration before production if such rows already exist.
