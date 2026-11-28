# Atlas and Vercel Setup

Status: Atlas development database configured and seeded. Vercel configuration is intentionally deferred.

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

The seed is idempotent, upserts by natural keys and never deletes unrelated records. It writes Site Settings, About Page, Projects, Experience and Social Links only.

## Deferred Vercel Configuration

When deployment work begins, configure Vercel environment variables separately.

### Production

```env
NEXT_PUBLIC_SITE_URL=https://builtbyanmol.dev
MONGODB_URI=mongodb+srv://<production-user>:<password>@<cluster-host>/?retryWrites=true&w=majority
MONGODB_DB_NAME=portfolio_prod
```

### Preview

```env
NEXT_PUBLIC_SITE_URL=<preview-deployment-or-canonical-preview-URL>
MONGODB_URI=mongodb+srv://<preview-user>:<password>@<cluster-host>/?retryWrites=true&w=majority
MONGODB_DB_NAME=portfolio_preview
```

Preview must use a different database user and database name from production. Preview admin mutations and contact email delivery remain disabled until their dedicated implementation phases.

## Deferred Operations

- Configure Vercel Production and Preview environment variables.
- Protect preview deployments with Vercel Authentication.
- Add the Vercel network access rule in Atlas.
- Seed the preview database after review.
- Seed production only from approved final content.
- Verify all model indexes after the first production connection.
