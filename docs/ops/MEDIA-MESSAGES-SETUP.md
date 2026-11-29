# Media and Messages Setup

Status: implementation complete; Blob and Resend credentials configured locally and verified on 2026-11-29.

## Fill These Values Locally

The following keys are configured in `.env.local`:

```env
BLOB_READ_WRITE_TOKEN=
RESEND_API_KEY=
RESEND_FROM_EMAIL=
CONTACT_NOTIFICATION_EMAIL=
```

### Vercel Blob

1. Create or open the portfolio Blob store.
2. Use public Blob access for portfolio images and resume/PDF delivery.
3. Copy the store read-write token into `BLOB_READ_WRITE_TOKEN`.
4. Restart the development server after changing the value.

If the token is removed, the media page explains that uploads are disabled and the upload API returns `503`.

### Resend

1. Verify the sender domain with SPF, DKIM and DMARC.
2. Set `RESEND_API_KEY`.
3. Set `RESEND_FROM_EMAIL` to a verified sender.
4. Set `CONTACT_NOTIFICATION_EMAIL` to the inbox that should receive portfolio contact messages.
5. Restart the development server.

If `CONTACT_NOTIFICATION_EMAIL` is left empty, contact notifications fall back to the public contact email stored in Site Settings.

## Behavior Before Credentials

- Contact messages are still saved to MongoDB.
- Their email-delivery state is recorded as `failed` with a safe configuration note.
- The admin inbox is fully usable and reply controls remain disabled.
- Media uploads are rejected without writing a Blob or database record.

## Security and Limits

- Admin-only media uploads with same-origin, TOTP-backed session and 20-per-hour limits.
- Magic-byte validation accepts only JPEG, PNG, WebP, AVIF and PDF.
- Image and PDF files must be 4 MB or less, and decoded image limits prevent decompression abuse. This stays below Vercel's server-upload request limit.
- SVG, HTML, executable files, disguised MIME types and unsafe filenames are rejected.
- Image alt text is mandatory; dimensions and SHA-256 checksums are stored.
- Blob paths are environment-scoped and generated server-side.
- Development image optimization permits private-IP resolution because some local networks resolve Vercel Blob through NAT64. Production keeps Next.js SSRF protection enabled.
- Contact submissions use a honeypot, UUID idempotency keys, request-size limits and per-IP/global rate limits.
- Stored message text is rendered as plain text only.
- Replies are sent through Resend only after rechecking the admin session, origin and mutation limit.

## Verification After Filling Credentials

```bash
npm run check
npm run build
npm run test:e2e
```

Then manually verify:

1. Upload each supported media type and confirm preview, alt text and dimensions.
2. Confirm SVG/HTML and oversized files are rejected.
3. Move an unreferenced asset to trash and restore it.
4. Confirm referenced media cannot be trashed.
5. Submit the public contact form and receive the Resend notification.
6. Reply from the admin inbox and confirm the visitor receives it.
