# Portfolio v2

Database-backed portfolio for Anmol Singh, built with Next.js App Router, TypeScript, Tailwind CSS and Motion.

## Status

Phase 1 is complete. Phase 2 now includes the server-only MongoDB layer, typed models, validation, indexes, migration mapping and dry-run-first seed tooling. Live database wiring waits for production/preview MongoDB credentials.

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
npm run db:migrate
npm run db:migrate:apply
```

End-to-end tests use the locally installed Google Chrome channel, so no Playwright browser download is required.

## Database

Copy `.env.example` to `.env.local` and provide the MongoDB target values. Seed and migration commands are dry-run by default; `:apply` writes to the configured database. The preview seed refuses to write to `portfolio_prod` unless `--allow-production` is explicitly supplied.

Legacy migration requires `SOURCE_MONGODB_URI` and optionally `SOURCE_DB_NAME`. It migrates only current settings/About copy, Projects, Experience and Social Links. Skills, achievements, admins, contact messages, media and Cloudinary references are excluded.

## Documentation

- `docs/IMPLEMENTATION-SPEC.md`
- `docs/design/DESIGN-DIRECTION.md`
- `docs/security/SECURITY-BASELINE.md`
- `docs/ops/FREE-TIER-ENVIRONMENTS.md`
- `docs/ops/ATLAS-VERCEL-SETUP.md`
- `docs/agent-workflow/SKILL-PREFLIGHT.md`
- `GLOSSARY.md`
