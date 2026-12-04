# Portfolio v2

Database-backed portfolio for Anmol Singh, built with Next.js App Router, TypeScript, Tailwind CSS and Motion.

## Status

Phases 1 and 2 are complete. Phase 3 authentication and security are implemented. Admin content management includes Site Settings, About, Projects, Experience and Social Links CRUD, a validated media library and contact inbox. Local Blob uploads and Resend contact delivery are configured and verified end to end.

All supplied portfolio media is uploaded to Blob and referenced from Site Settings and Projects. The home page includes the database-backed hero, non-wrapping Tech Stack marquee, project showcase, expandable Experience timeline, live blue GitHub contribution skyline and an interactive cream-on-black halftone wordmark footer with blue pointer displacement. The fixed dock uses WebGL liquid-glass motion, per-channel SVG backdrop refraction of the labels/icons for the content-only chromatic lens rim, and per-icon feedback. `/resume` displays the current DB-backed PDF inline with open/download actions. The theme switch is present but intentionally deferred.

## Commands

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run check
npm run db:seed
npm run db:seed:apply
npm run db:hero:backfill
npm run db:hero:backfill:apply
npm run db:showcase:backfill
npm run db:showcase:backfill:apply
npm run db:migrate
npm run db:migrate:apply
npm run admin:setup
```

End-to-end tests use the locally installed Google Chrome channel, so no Playwright browser download is required.

## Database

Copy `.env.example` to `.env.local` and provide the MongoDB target values. Seed and migration commands are dry-run by default; `:apply` writes to the configured database. The preview seed refuses to write to `portfolio_prod` unless `--allow-production` is explicitly supplied.

### Local development

Local development now uses the MongoDB instance already running on `127.0.0.1:27017`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/portfolio_dev
MONGODB_DB_NAME=portfolio_dev
```

The existing Atlas URI is preserved as `MONGODB_URI_ATLAS` in `.env.local` for switching back later. Local content was migrated from Atlas, including admin/auth collections. Local and Atlas are separate copies after this point: edits made locally do not sync automatically.

When `NEXT_PUBLIC_SITE_URL` points at localhost, `next.config.ts` disables Next image optimization locally. This avoids the local NAT64 resolution issue with Vercel Blob; production keeps normal image optimization.

Legacy migration requires `SOURCE_MONGODB_URI` and optionally `SOURCE_DB_NAME`. It migrates only current settings/About copy, Projects, Experience and Social Links. Skills, achievements, admins, contact messages, media and Cloudinary references are excluded.

Public database reads use Next.js `use cache`, `cacheLife('max')` and the cache tags defined in `src/server/portfolio/cache-tags.ts`. Future content mutations must call the invalidation helper in `src/server/portfolio/invalidate.ts`.

Admin authentication and environment setup are documented in `docs/ops/AUTH-SETUP.md`.
Admin content workflows are documented in `docs/ops/ADMIN-CONTENT.md`.
Media and message credential setup is documented in `docs/ops/MEDIA-MESSAGES-SETUP.md`.
Portfolio media mapping is documented in `docs/ops/PORTFOLIO-MEDIA.md`.

## Documentation

- `docs/IMPLEMENTATION-SPEC.md`
- `docs/design/DESIGN-DIRECTION.md`
- `docs/security/SECURITY-BASELINE.md`
- `docs/ops/AUTH-SETUP.md`
- `docs/ops/ADMIN-CONTENT.md`
- `docs/ops/MEDIA-MESSAGES-SETUP.md`
- `docs/ops/PORTFOLIO-MEDIA.md`
- `docs/ops/GITHUB-ACTIVITY.md`
- `docs/ops/FREE-TIER-ENVIRONMENTS.md`
- `docs/ops/ATLAS-VERCEL-SETUP.md`
- `docs/agent-workflow/SKILL-PREFLIGHT.md`
- `GLOSSARY.md`
