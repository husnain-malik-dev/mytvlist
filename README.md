# My TV List

My TV List is a Next.js application for discovering movies and TV shows, maintaining personal lists, and participating in forum discussions.

## Requirements

- Node.js 20 (see `.nvmrc`)
- PostgreSQL
- Clerk application
- TMDB API key
- UploadThing credentials

## Local setup

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Copy `.env.example` to `.env` and fill in the credentials.

3. Validate and generate Prisma Client:

   ```bash
   npm run prisma:validate
   npm run prisma:generate
   ```

4. Apply database migrations in a development database:

   ```bash
   npx prisma migrate dev
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

The app is available at <http://localhost:3000>.

## Quality checks

```bash
npm run lint
npm run typecheck
npm run prisma:validate
npm run build
npm audit --audit-level=high
```

Run the complete launch gate with `npm run check`.

## Clerk webhook

Configure Clerk to send `user.created`, `user.updated`, and `user.deleted` events to `/api/webhooks/clerk`. Store the endpoint signing secret as `CLERK_WEBHOOK_SIGNING_SECRET`.

## Free production safeguards

- Rate limits and forum reports use PostgreSQL; no Redis service is required.
- Set `ADMIN_USER_IDS` to a comma-separated list of Clerk user IDs that operate moderation at `/admin/moderation`.
- Set `CSP_REPORT_ONLY=true` during staging. Review browser CSP reports, then set it to `false` before public launch.
- `/api/health` checks application and database availability and can be monitored by a free uptime service.
- Server logs are structured JSON so the hosting provider's free logs remain searchable.
- GitHub Actions tests every migration against PostgreSQL, scans Git history with Gitleaks, and fails on high-severity dependency advisories.

## Deployment

1. Create separate production Clerk, Supabase, UploadThing, and TMDB credentials.
2. Back up the database and run `npx prisma migrate deploy` through `DIRECT_URL`.
3. Deploy the exact commit that passed CI.
4. Verify `/api/health`, sign-in, webhook sync, watchlists, forum reports, and uploads.
5. Keep the previous deployment available for rollback.

Keep `DATABASE_URL` pooled and least-privileged. Use `DIRECT_URL` only for migrations. Enable Supabase backups and test a restore before opening registration. Never commit `.env` files or provider secrets.

## Moderation operations

Reports are stored in `ModerationReport` with `OPEN` status. Until an admin dashboard is added, review them in the Supabase table editor. Set a report to `RESOLVED` and populate `resolvedAt` after review. To suspend community actions for a user, set `User.suspendedAt`; clearing it restores access.
