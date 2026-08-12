# My TV List

My TV List is a Next.js application for discovering movies and TV shows, maintaining personal lists, and participating in forum discussions.

## Requirements

- Node.js 18 or newer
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
```

## Clerk webhook

Configure Clerk to send `user.created`, `user.updated`, and `user.deleted` events to `/api/webhooks/clerk`. Store the endpoint signing secret as `CLERK_WEBHOOK_SIGNING_SECRET`. The legacy `CLERK_WEBHOOK_SECRET` name is also accepted for compatibility.

## Deployment

Run migrations with `npx prisma migrate deploy` before starting the application. Keep `DATABASE_URL` and `DIRECT_URL` configured in the deployment environment, and never commit `.env` files or provider secrets.
