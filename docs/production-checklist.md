# Production checklist

## Before every deployment

- Confirm CI and Gitleaks pass.
- Confirm `npm audit --audit-level=high` reports zero vulnerabilities.
- Back up PostgreSQL and verify the latest restore test date.
- Run `prisma migrate deploy` before switching application traffic.
- Confirm `npm run build:vinext` succeeds before deploying the Worker.
- Verify production uses live Clerk keys and the production webhook signing secret.
- Verify `NEXT_PUBLIC_APP_URL`, `SUPPORT_EMAIL`, and `ADMIN_USER_IDS`.

## Smoke test

- `/api/health` returns HTTP 200.
- Sign up, sign in, sign out, and user webhook synchronization work.
- Search, title pages, add/update/remove watchlist, and toast feedback work.
- Create, edit, report, vote, reply, and remove forum content work.
- Image upload rejects unauthenticated users and files over 4 MB.
- Mobile navigation, keyboard navigation, focus states, and error pages work.
- `wrangler tail mytvlist` shows no unhandled request errors during the smoke test.

## Incident and rollback

- Keep the previous application deployment available.
- Do not reverse a database migration blindly. Restore from backup or ship a tested corrective migration.
- Review structured error logs by `event` and timestamp.
- Rotate any exposed provider secret immediately and update the deployment environment.
