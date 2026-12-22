# Authentication and Security Setup

Status: implementation complete; local administrator provisioned on 2026-11-29 with TOTP enrollment pending. External production credentials remain pending.

## Implemented

- Better Auth with the MongoDB adapter.
- Password plus TOTP authenticator verification.
- Encrypted, single-use recovery codes.
- No public registration.
- Persistent five-day database sessions with a two-session maximum.
- Session listing, individual revocation and revoke-all-other actions.
- Password reset through Resend with one-hour, single-use tokens.
- Account lockout after five consecutive second-factor failures.
- Route-specific rate limits with Upstash in production and an in-memory fallback locally.
- Same-origin checks, Next.js Server Action CSRF protection and strict script CSP on admin routes.
- Server-side blocking of the two-factor disable endpoint.
- Safe audit logging for sign-in, 2FA, recovery, password and session events.
- Admin routes excluded from indexing and caching.

## Required Local Values

`.env.local` must contain:

```env
BETTER_AUTH_SECRET=<at least 32 random bytes, base64 is suitable>
BETTER_AUTH_URL=http://localhost:3000
```

A development secret has been generated locally. It is ignored by Git and must never be reused in production.

Better Auth database transactions are enabled automatically in production and disabled by default for local standalone MongoDB. Set `AUTH_MONGODB_TRANSACTIONS=true` or `false` to override when the database topology differs.

The local administrator bootstrap values are currently stored in the ignored `.env.local` file. Read the generated `ADMIN_PASSWORD` from that file, store it in a password manager, and remove the `ADMIN_PASSWORD` line after TOTP enrollment.

For password reset email, also set:

```env
RESEND_API_KEY=
RESEND_FROM_EMAIL=
```

The Resend sending domain must have SPF, DKIM and DMARC configured before production use.

## Create the Single Administrator

Add these values temporarily to `.env.local`:

```env
ADMIN_NAME=Anmol Singh
ADMIN_EMAIL=<admin ID or email>
ADMIN_PASSWORD=<8-128 characters with upper, lower, number and symbol>
```

`ADMIN_EMAIL` may be a username-style admin ID such as `anmol.creates`; the login flow normalizes it internally to `anmol.creates@admin.portfolio.local` for Better Auth storage and accepts it in the Admin ID field.

Validate without writing:

```bash
npm run admin:setup
```

Create the one administrator:

```bash
npm run admin:setup -- --apply
```

The command refuses to add a user when one already exists. It never prints the password or secret. Remove `ADMIN_PASSWORD` from `.env.local` immediately after successful creation.
The bootstrap script enables registration only inside its own short-lived process; no deployed environment variable can re-enable public sign-up.

## First Login and TOTP

1. Open `/admin/login` and enter the administrator email and password.
2. A new account without TOTP is directed to `/admin/setup-2fa`.
3. Scan the QR code with a standard authenticator app.
4. Download or record the recovery codes before confirming the six-digit code.
5. Confirm the code. The admin opens only after TOTP is enabled.
6. Store recovery codes offline. Each code works once.

Do not disable TOTP. There is intentionally no disable action in the admin interface.
The Better Auth two-factor disable endpoint is blocked server-side as well; recovery from total authenticator and recovery-code loss requires a database-level reset by the operator.

## Production Rate Limiting

Create one free Upstash Redis database and set these only in the Vercel Production environment:

```env
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

Production rate limiting fails closed if these values are absent. Local development uses a process-local fallback because there is no Redis subscription requirement.
`BETTER_AUTH_SECRET` is also required in production and must contain at least 32 characters.

Better Auth's own auth endpoints use the same Redis-backed secondary storage in production, so requests sent directly to `/api/auth/*` cannot bypass route limits.

## Route Budgets

| Route | Budget |
|---|---|
| Login | 5 attempts / 15 minutes per IP and account |
| TOTP or recovery code | 5 attempts / 15 minutes |
| Password reset request | 3 requests / hour per IP and account |
| Admin mutation | 60 / minute per session |
| Admin upload | 20 / hour per session |
| Contact burst | 3 / 10 minutes per IP |
| Contact daily | 20 / day per IP |
| CSP report | 30 / minute per IP |
| Music lyrics lookup | 120 / minute per IP |

## Password Reset

1. Open `/admin/forgot-password`.
2. The response is generic whether or not the address exists.
3. Resend delivers a one-hour, single-use link.
4. The reset revokes every old session.
5. The new password must contain at least 8 characters with uppercase, lowercase, a number and a symbol.

If Resend is not configured, the reset form reports that email delivery is unavailable rather than pretending a message was sent.

## Sessions and Audit

- Sign-in sets a persistent browser cookie for five days; sessions expire after five days of inactivity and refresh at most once per day.
- Creating a third session removes the oldest session before the new one is retained.
- Password changes and revoke-all-other-session actions invalidate other sessions.
- Audit metadata stores hashed IP and user-agent identifiers; passwords, cookies, session tokens and full request bodies are never logged.

## Content Security Policy

- Public pages remain statically rendered and use a static CSP. Inline scripts are permitted because the current Next.js static bootstrap requires them; remote script origins are not.
- Admin pages are dynamic and use nonce-based, strict-dynamic script CSP.
- Inline styles are allowed because Next.js and the current styling pipeline require them. Script restrictions remain independently strict.
- CSP violations are rate limited and logged without query strings, cookies or form data.

This trade-off preserves the explicit static-first performance requirement. Moving public pages to nonce-based CSP would force dynamic rendering and was rejected.

## Verification

```bash
npm run check
npm run build
npm run test:e2e
npm run admin:setup
```

Once credentials are supplied, also verify the live password login, TOTP enrollment, recovery-code login, password reset, session revocation and audit entries manually.
