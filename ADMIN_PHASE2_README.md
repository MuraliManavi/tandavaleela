# Tandava Leela Admin Portal - Phase 2

## Included
- Server-side Admin session verification through `/api/auth/me`.
- Database loading for students, parents, batches, attendance, timetable and media.
- Student registration/edit/deactivation/deletion and QR generation.
- Parent account creation and profile editing.
- Batch creation/edit/deletion.
- Timetable creation/edit/deletion.
- Attendance marking (present/absent), manual QR token entry and camera QR scanning where the browser supports `BarcodeDetector`.
- Media upload, student tagging, publish/hide and delete.
- Admin records and authentication do not use localStorage/sessionStorage.

## Apply
Copy `src/app/admin/page.tsx` into the same path in your project, replacing the existing file.

Expected APIs:
- GET/POST `/api/data/[resource]`
- PATCH/DELETE `/api/data/[resource]/[id]`
- POST `/api/media/upload`
- GET `/api/auth/me`
- POST `/api/auth/logout`

## Important deployment notes
- The current media upload API writes to `public/uploads`. This is local-development storage and is not durable on serverless hosting. Configure persistent object storage before deploying.
- Camera scanning requires a secure context (HTTPS or localhost) and browser support for `BarcodeDetector`; manual token entry remains available.
- Student deletion is permanent. Confirm that the related cascade behavior matches your data-retention policy before production use.
