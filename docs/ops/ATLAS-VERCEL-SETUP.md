# Atlas and Vercel Setup

Status: Atlas development database configured, seeded and verified through the public cached query layer. Vercel configuration is intentionally deferred.

## Atlas Structure

Use one Atlas project and one free M0 cluster. Separate environments through database names, scoped database users and environment variables.

| Environment | Database | Atlas user role | Scope |
|---|---|---|---|
| Local development | `portfolio_dev` | `readWrite` | `portfolio_dev` only |
| Preview | `portfolio_preview` | `readWrite` | `portfolio_preview` only |
| Production | `portfolio_prod` | `readWrite` | `portfolio_prod` only |

Create separate database users with strong generated passwords. Do not use the Atlas account owner, Atlas Admin, cluster administration roles or `readWriteAnyDatabase` for application traffic.

## Local Environment

`.env.local` contains only the local development values:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
MONGODB_URI=mongodb+srv://<dev-user>:<password>@<cluster-host>/?retryWrites=true&w=majority
MONGODB_DB_NAME=portfolio_dev
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=<generated secret>
```

Never commit `.env.local` or paste credentials into documentation, source code or chat.

## Network Access

- Add the current development machine IP for local work.
- Vercel Preview and Production functions use dynamic egress by default. On the free plan, Atlas may require allowing `0.0.0.0/0`.
- Network access is cluster-wide, so database-scoped users and least-privilege roles are mandatory.

## Seeding

Validate without writing:

```bash
npm run db:seed
```

Apply the curated initial content:

```bash
npm run db:seed:apply
```

The seed is idempotent, upserts by natural keys and never deletes unrelated records. It writes Site Settings, Projects, Experience, Social Links and Tech Stack entries only.

## Deferred Vercel Configuration

When deployment work begins, configure Vercel environment variables separately.

### Production

```env
NEXT_PUBLIC_SITE_URL=https://builtbyanmol.dev
MONGODB_URI=mongodb+srv://<production-user>:<password>@<cluster-host>/?retryWrites=true&w=majority
MONGODB_DB_NAME=portfolio_prod
BETTER_AUTH_URL=https://builtbyanmol.dev
BETTER_AUTH_SECRET=<production secret>
RESEND_API_KEY=<production Resend key>
RESEND_FROM_EMAIL=<verified sender>
CONTACT_NOTIFICATION_EMAIL=<notification inbox>
BLOB_READ_WRITE_TOKEN=<production Blob token>
UPSTASH_REDIS_REST_URL=<production Upstash URL>
UPSTASH_REDIS_REST_TOKEN=<production Upstash token>
```

### Preview

```env
NEXT_PUBLIC_SITE_URL=<preview-deployment-or-canonical-preview-URL>
MONGODB_URI=mongodb+srv://<preview-user>:<password>@<cluster-host>/?retryWrites=true&w=majority
MONGODB_DB_NAME=portfolio_preview
BETTER_AUTH_URL=<preview-deployment-URL>
BETTER_AUTH_SECRET=<separate preview secret>
```

Preview must use a different database user, database name and auth secret from production. Preview admin mutations, production Redis credentials and contact email delivery remain disabled until their dedicated implementation phases. See `docs/ops/AUTH-SETUP.md` for the one-time administrator bootstrap.

## Deferred Operations

- Configure Vercel Production and Preview environment variables.
- Protect preview deployments with Vercel Authentication.
- Add the Vercel network access rule in Atlas.
- Seed the preview database after review.
- Seed production only from approved final content.
- Verify all model indexes after the first production connection.
