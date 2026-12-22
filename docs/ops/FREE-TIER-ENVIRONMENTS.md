# Free-Tier Environment and Backup Model

## Constraints

The project must run without paid subscriptions. Production and preview therefore share underlying free infrastructure, but must not share credentials or editable data.

## MongoDB

- One Atlas M0 cluster.
- Separate database names: `portfolio_prod` and `portfolio_preview`.
- Separate database users scoped to their respective databases.
- Local development uses `portfolio_dev` with the same least-privilege principle.
- No schema may depend on a dedicated paid cluster.

## Upstash

- One free Redis database.
- Use Upstash only in production for distributed rate limiting and security counters.
- Local and preview environments do not receive the production Upstash token.
- Local development and local production builds served from localhost use an in-memory fallback. Deployed production fails closed when Upstash credentials are missing.
- Better Auth auth endpoints and custom server-action limits both use the production Redis database.

## Authentication Secrets

- Every environment has a separate `BETTER_AUTH_SECRET`.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` are temporary bootstrap values and are removed after the single administrator is created.
- Preview must not reuse production sessions, auth secrets or admin accounts.

## Vercel Blob

- One Blob store.
- Production receives the Blob write token.
- Preview deployments do not expose media mutation endpoints and do not receive production write access in client code.
- All server uploads derive their prefix from the trusted deployment environment, never from user input.

## Vercel Environments

- Separate environment values for Production, Preview and Development.
- Preview deployments are protected with Vercel Authentication Standard Protection.
- Preview admin access and contact email sending are disabled.
- The admin panel is enabled only in production and local development.

## Backups

- Atlas free-tier backups are not assumed to be available.
- Provide an encrypted `mongodump` backup script.
- Provide an authenticated admin-only encrypted backup download.
- Keep media originals outside Vercel Blob; the Portfolio Owner will provide final source assets.
- Document restore verification before production cutover.

## Residual Risk

- Shared free-infrastructure quotas can be exhausted by preview or development mistakes.
- MongoDB database separation and scoped users provide access isolation but not physical instance isolation.
- Production-only external credentials and protected previews reduce the blast radius.
