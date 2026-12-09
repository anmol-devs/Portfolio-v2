# 0004 - Static Public CSP and Dynamic Admin CSP

## Status

Accepted - 2026-11-29

## Context

The public portfolio must remain fast and statically rendered. Next.js nonce-based CSP requires dynamic rendering per request, which conflicts with that performance requirement and with the approved Cache Components design.

The admin panel handles sensitive authentication state and already requires dynamic request-time rendering because it reads the session.

## Decision

- Public pages use a static CSP that allows only self-hosted scripts plus the framework's required inline bootstrap, with no `unsafe-eval` in production and no remote script origins.
- Admin pages use a per-request nonce with `strict-dynamic` for scripts.
- Image, media and connection access to Vercel Blob is explicitly allow-listed so database-backed covers and audio can stream without broadening other origins.
- Inline styles remain allowed because the current Next.js styling pipeline injects them; this does not relax script execution.
- CSP reports are rate limited and sanitized before logging.

## Consequences

- Public pages stay static and cacheable.
- Admin script execution has a stronger CSP boundary than the public site.
- The public policy still depends on React escaping and the project-wide ban on rendering untrusted HTML.
- Public nonce-based CSP or hash-based CSP should be reconsidered only if static rendering is no longer a requirement or the experimental SRI path becomes production-ready.
