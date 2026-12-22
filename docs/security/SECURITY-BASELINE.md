# Security Baseline

## Scope

Security applies to the public site, admin panel, API routes, server actions, database, media storage, email delivery and deployment configuration.

## Admin Authentication

- One Administrator account.
- Password plus TOTP authenticator verification.
- TOTP is provided through the open-source Better Auth Two-Factor plugin and a standard authenticator app; it requires no paid MFA provider or SMS service.
- One-time recovery codes stored hashed.
- Password reset through Resend using short-lived, single-use, hashed tokens.
- No public registration.
- Login, reset and second-factor attempts are rate limited.

## Sessions

- Database-backed server-side sessions.
- Secure, HTTP-only, same-site cookies.
- At most two active sessions.
- Session list and individual/all-session revocation.
- Persistent five-day login cookie with automatic session expiry after five days of inactivity.
- Password changes and sign-out-everywhere revoke all existing sessions.

## Request Protection

- Distributed rate limiting through Upstash Redis.
- Separate budgets for public contact submissions, authentication, password reset, uploads and admin mutations.
- Per-IP, per-account and per-session limits where applicable.
- CSRF-resistant same-origin mutations and origin checks.
- Idempotency protection for duplicate submissions.
- Request size limits and server-side schema validation.

## Audit Logging

- Record successful and failed logins, second-factor failures, content mutations, media deletion, password changes, recovery-code use and session revocation.
- Record actor, action, target, timestamp, request ID and safe metadata.
- Never log passwords, tokens, cookies, secrets or full sensitive payloads.

## Input and Output Safety

- Validate all input with a shared schema layer.
- Store long-form content as plain text, never trusted HTML.
- Do not use unsanitized HTML rendering.
- Validate all outbound URLs and restrict supported protocols.
- Use parameterized database operations through Mongoose.

## Browser and Script-Injection Defense

- Treat all database, admin-entered and external content as untrusted.
- Never render admin content through `dangerouslySetInnerHTML`.
- Do not enable Markdown or rich-text HTML rendering in version one.
- Rely on React output escaping for visible text, while still validating and constraining fields at the server boundary.
- Safely serialize JSON-LD, escaping characters that could terminate a script context.
- Do not use `eval`, `new Function`, dynamic script strings or unvalidated remote code.
- Allow only approved URL protocols such as HTTPS, `mailto:` and `tel:`; reject `javascript:`, unexpected `data:` URLs and protocol-relative redirects.
- Reject SVG and HTML uploads. Serve PDF documents as attachments rather than active inline pages.
- Configure a strict Content Security Policy with no `unsafe-eval` and no arbitrary third-party script origins.
- Permit only the framework bootstrap and explicitly approved analytics origins required by the installed Next.js version.
- Keep style inline allowance to the minimum required by Next.js/Motion; script restrictions must remain independently strict.
- Set `frame-ancestors` and compatible frame headers to prevent clickjacking.
- Set `X-Content-Type-Options: nosniff`, HSTS, a strict referrer policy and a restrictive Permissions Policy.
- Prefer browser security controls such as Trusted Types or CSP reporting where compatible, and validate them with report-only deployment before enforcement.
- Log sanitized CSP violations through a rate-limited reporting endpoint when practical; never log cookies, tokens or personal form content.
- Test stored and reflected injection attempts in every text field, URL field, upload name and metadata field.
- Run browser security tests proving that injected `<script>`, event-handler, encoded HTML and `javascript:` payloads cannot execute.

## Media Security

- Admin-only uploads.
- Server-side file type, MIME and magic-byte validation.
- Allow only JPEG, PNG, WebP, AVIF and PDF in version one.
- Reject SVG and executable content.
- Enforce per-file size limits.
- Store binaries in Vercel Blob; MongoDB stores metadata only.
- Block deletion while an asset is referenced.
- Require image alt text.

## Contact Form

- Hidden honeypot field.
- Server-side validation and length restrictions.
- Rate limiting and burst protection.
- Store the message even if the Resend notification fails, and surface delivery status in the admin inbox.
- Never expose the recipient email or Resend credentials to the client.

## External Integrations

- GitHub requests use a server-held token and cached responses.
- Google Analytics loads only after consent.
- Resend domain must use verified SPF, DKIM and DMARC configuration.
- All secrets live in deployment environment configuration, never in the repository or MongoDB.

## Public and Preview Protection

- Admin pages are excluded from indexing and public navigation.
- Draft previews require authentication.
- Vercel preview deployments require access control.

## Headers and Transport

- HTTPS only with HSTS.
- Content Security Policy.
- `X-Content-Type-Options: nosniff`.
- Strict referrer policy.
- Frame protection through `frame-ancestors` and compatible headers.
- Restrict unnecessary browser capabilities through Permissions Policy.
- Secure Cross-Origin resource policies where compatible with media delivery.

## Operations

- Use free-tier logical isolation: separate MongoDB database names and database-scoped users for production/preview development, a production-only Upstash instance, production-only media uploads, environment-scoped Vercel secrets and protected preview deployments.
- Database indexes for authentication, rate-limit-sensitive and public query paths.
- Encrypted `mongodump` exports and an authenticated admin backup export with a documented restore procedure.
- Dependency and secret scanning in CI.
- Security headers and authentication flows verified in production-like conditions.
- No generic request blocking that would also block legitimate concurrent page assets; limits are route-specific.
