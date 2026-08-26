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
3. Run `npm run build:vinext` and deploy the exact commit that passed CI with `npm run deploy:vinext`.
4. Configure the Worker secrets and build variables in Cloudflare Workers. Keep `DIRECT_URL` in the migration environment only; the running Worker uses the pooled `DATABASE_URL`.
5. Verify `/api/health`, sign-in, webhook sync, watchlists, forum reports, and uploads on the generated `workers.dev` URL.
6. Add a custom domain only after the `workers.dev` smoke test passes, then update `NEXT_PUBLIC_APP_URL` and Clerk redirect/webhook settings.
7. Keep the previous Worker version available for rollback.

### Cloudflare Workers setup

The production Worker is configured in `wrangler.jsonc` as `mytvlist`. The vinext build supports the existing App Router, server-rendered pages, route handlers, proxy, and Server Actions.

For the GitHub-connected `mytvlist` Worker, use these Cloudflare build settings:

- Root directory: `/`
- Node.js version: `22`
- Build command: `npm run build:vinext`
- Deploy command: `npm run deploy:vinext`

Add the values from `.env.example` to the Worker environment. Put `DATABASE_URL`, `TMDB_API_KEY`, Clerk server keys, and UploadThing keys in Secrets; add the `NEXT_PUBLIC_*` values, `SUPPORT_EMAIL`, `ADMIN_USER_IDS`, and `CSP_REPORT_ONLY` as variables available during both build and runtime. Do not add `DIRECT_URL` to the Worker; use it only when running migrations.

Authenticate Wrangler once, then deploy from the repository root:

```bash
npx wrangler login
npx prisma migrate deploy
npm run build:vinext
npm run deploy:vinext
```

For a local Worker-runtime preview, run `npm run start:vinext` in a second terminal after the build, then stop it before deploying.

The Worker uses the existing PostgreSQL database through Prisma's `@prisma/adapter-pg` adapter. `nodejs_compat` is enabled in the generated Wrangler configuration.

Store production secrets with Wrangler or the Cloudflare dashboard rather than committing them:

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put TMDB_API_KEY
npx wrangler secret put CLERK_SECRET_KEY
npx wrangler secret put CLERK_WEBHOOK_SIGNING_SECRET
npx wrangler secret put UPLOADTHING_TOKEN
npx wrangler secret put UPLOADTHING_SECRET
```

Set `NEXT_PUBLIC_APP_URL` to the deployed URL and set `CSP_REPORT_ONLY=false` before opening public registration.

Keep `DATABASE_URL` pooled and least-privileged. Use `DIRECT_URL` only for migrations. Enable Supabase backups and test a restore before opening registration. Never commit `.env` files or provider secrets.

## Moderation operations

Reports are stored in `ModerationReport` with `OPEN` status. Until an admin dashboard is added, review them in the Supabase table editor. Set a report to `RESOLVED` and populate `resolvedAt` after review. To suspend community actions for a user, set `User.suspendedAt`; clearing it restores access.
