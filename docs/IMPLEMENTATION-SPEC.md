# Portfolio v2 Implementation Specification

Status: Approved for implementation - Phases 1-3 complete with TOTP enrolled; primary admin CRUD, media library, contact inbox, homepage folder showcase and project case-study routes implemented; local Blob and Resend integrations verified; analytics/backup and production deployment pending
Date: 2026-12-06

Authoritative supporting documents:

- `PROFILE_DATA.md`
- `GLOSSARY.md`
- `docs/design/DESIGN-DIRECTION.md`
- `docs/security/SECURITY-BASELINE.md`
- `docs/ops/FREE-TIER-ENVIRONMENTS.md`
- ADRs `0001` to `0003`

## 1. Product

Build a fast, responsive, database-backed Next.js portfolio for Anmol Singh. Visitors must understand who he is, what he builds, his engineering experience and how to contact him without navigating unnecessary sections.

MongoDB is the source of truth for all editable content. The public site and admin panel are one Next.js application. The old portfolio remains untouched until production cutover.

### In Scope

- Public home page
- Database-backed profile, hero, projects, experience, social links, resume metadata, SEO and page copy
- Authenticated single-admin panel
- Resend contact notifications and admin replies
- Vercel Blob media storage
- Google Analytics 4 behind consent
- GitHub contribution heatmap
- MongoDB data migration of selected text content
- Free-tier-compatible production and preview isolation

### Out of Scope

- Skills section or Skill collection
- Achievements/certifications section or collection
- Sponsors, testimonials, blog, books or component showcase
- Blog/CMS extensibility beyond the initial collections
- Cloudinary or Cloudinary asset migration
- Paid subscriptions, separate paid database clusters or paid backup products
- Reduced-motion mode
- GSAP, testimonial marquees, sponsor marquees or technology marquees
- Site-wide custom cursor, cursor-following character, sound toggle or theme transition

## 2. Routes

### Public

- `/` - Hero, About, Selected Projects, Experience, GitHub Activity, Music & Live Watch, Footer
- `/projects` - Cursor-following project index with one shared cover, keyboard focus preview and touch-safe rows
- `/projects/[slug]` - Project case study with shared-element cover transition, narrative, technologies and adjacent-project navigation
- About content lives in the homepage About section; the standalone route is removed
- `/contact` - Dark two-tab contact surface with a 40-day book-a-call calendar and direct message form
- `/privacy` - Analytics, cookies and contact-message processing notice
- `/resume` - Inline resume viewer with open and download actions
- `/resume/file` - Same-origin inline PDF response for the viewer
- `/resume/download` - Attachment response with the configured resume filename
- `/robots.txt` and `/sitemap.xml`
- `not-found` page

### Admin

- `/admin/login`
- `/admin/two-factor`
- `/admin/forgot-password`
- `/admin/reset-password`
- `/admin` - Dashboard
- `/admin/settings`
- `/admin/about` - Homepage About Section editor
- `/admin/projects` and `/admin/projects/new|edit`
- `/admin/experience`
- `/admin/social-links`
- `/admin/media`
- `/admin/messages`
- `/admin/security` - Sessions and audit log
- `/admin/backup`

Admin routes and API responses use `noindex`. No admin route is linked from the public dock.

### Bottom Dock

Exactly four links: Home, Projects, Resume and Contact, plus a deferred light/dark theme switch. Resume opens the dedicated PDF viewer page. The Contact link opens the dedicated `/contact` page. About lives in the homepage About section and is not a dock or footer item. Experience and GitHub Activity are not dock items.

The dock uses the Liquid Glass UI GlassLens segmented-control markup and optics on four real anchor links marked data-glass-option. Its measured #252627 track, 4px padding, 4px gaps and neutral-700 resting pill match the reference's dark rendering without an extra rim, shadow or backdrop blur; the selected highlight hides while the lens travels. The lens engine mounts after idle and omits only the off-dock page-reflection pass so route changes stay responsive; label painting and glass optics are unchanged. Hover and focus prefetch every route. Quick clicks, press-and-hold and horizontal drag-release all select links; there is no hover preview. Reduced motion or missing WebGL2 makes the highlight jump. Below 520px the same capsule keeps its horizontal width, stacks each icon above its label, and gains only the required vertical height so it fits down to 320px.

### Contact Page

`/contact` opens with 104px of clear top breathing room followed by a dark split editorial masthead: the profile name in Instrument Serif, role, and a factual grid for status, location, response time and live Asia/Kolkata time. The clock hydrates client-side from a local timer only, updates once per second including seconds, and reserves width with tabular numerals; it makes no API, database or email request. The masthead uses no card surface, portrait, marketing sentence or duplicated contact links. Below it, two morphing tabs provide Book a Call and Direct Contact. The tab shell stays on the page canvas so the page background remains continuous; the connected active-tab and panel surface uses a soft raise between surface-raised and canvas, while the inner form and calendar cards keep their existing lighter overlay surface. Book a Call uses the homepage hero portrait beside the host details and pairs them with a month calendar, time-slot selection, attendee details and a booked confirmation; month navigation is capped to a rolling 40-calendar-day window starting today, only months containing bookable days are reachable, today is never bookable and the first available date is the next eligible weekday. Direct Contact pairs contact details and social links with a two-column message form that posts to `/api/contact` and animates Sending and Message sent states. Both tabs use the dark palette, with muted sentence-case field labels separated from brighter values and smaller supporting text. Enabled buttons across the contact surface use pointer cursors; text selection and focus use the blue focus token across the site. Form controls render one soft 2px blue focus outline at 60% opacity, inset over the neutral border, with no second colored border or glow.

## 3. Technology

- Next.js App Router with TypeScript
- Tailwind CSS with CSS custom properties for design tokens
- `motion` for React orchestration and interruptible transitions; CSS for simple states
- MongoDB + Mongoose for portfolio data
- Better Auth with MongoDB adapter for authentication
- Better Auth Two-Factor plugin for TOTP and recovery codes
- Zod for shared server/client validation
- Vercel Blob for images and documents
- Resend for transactional email
- Upstash Redis + `@upstash/ratelimit` in production only
- Google Analytics 4 behind consent
- Vitest/Testing Library for unit and integration tests
- Playwright for browser, responsive and security-flow tests

Use `design-taste-frontend` as the primary visual implementation skill from an approved direction. Use the narrowest Emil skill for motion concerns and Matt skills for TDD/review. `modern-web-guidance` is supporting only.

## 4. Data Model

### Better Auth Collections

Use Better Auth-managed `user`, `session`, `account`, `verification` and `twoFactor` records. Create exactly one admin user through a protected seed/setup path. No public sign-up.

Enforce a maximum of two sessions per user through an auth hook. Sign-in persists a browser cookie for five days, and sessions expire after five days of inactivity. Password changes and revoke-all invalidate every other session.

### SiteSettings - singleton

Required singleton key: `key: "site"`.

- Identity: name, professional title, location, availability text/state
- SEO: site title, description, canonical base URL, OG image media reference
- Hero: tagline, focus, rotating role labels, hire-link label, hero artwork media reference and portrait media reference
- Contact: public email, phone, availability note, response-time note
- Section copy: Tech Stack, Projects, Experience, GitHub Activity, Contact, footer
- Resume: current media reference, file name, updated timestamp
- Social preview and favicon references where editable

### AboutPage - singleton

Required singleton key: `key: "about"`.

- Headline
- Short introduction
- Three to five biography paragraphs
- Education entries
- Current focus
- Working principles

### Project

- Category and separate public Live/Building state
- Active image-cover media reference
- title
- summary
- feature list
- technology names: string array
- optional case-study tagline, three or four paragraphs, two captions and two gallery media references
- live URL and optional GitHub URL
- status: Draft | Published | Archived
- featured flag
- manual order
- published timestamp
- created/updated timestamps

### Experience

- company
- role
- start date and optional end date/current flag
- location
- concise description
- technology names: string array
- visible flag
- manual order
- created/updated timestamps

### SocialLink

- platform
- URL
- icon key
- active flag
- manual order

### MediaAsset

- kind: Image | Document
- provider: vercel-blob
- storage key/path
- public URL
- file name
- MIME type
- byte size
- width/height for images
- required alt text for images
- checksum
- status: Active | Trash
- deleted timestamp
- created timestamp

### ContactMessage

- name
- email
- optional subject
- message
- read state
- replied timestamp
- notification delivery state
- safe request metadata/request ID
- created timestamp

### AdminAuditLog

- actor user ID
- action
- target type and ID
- safe metadata
- request ID
- created timestamp

No Skill, Achievement, Sponsor, Testimonial or Blog collections exist.

## 5. Public Experience

### Visual System

- Dark editorial base with selective warm paper surfaces
- Instrument Serif for display/italic accents
- Poppins for body and interface
- Geist Mono for small metadata only
- Self-hosted fonts through Next.js font loading
- One design system shared with the admin panel
- Solid surfaces only; no gradients anywhere in the public design

### Copy Rules

- Rewrite migrated copy to be concise and active.
- Hero subtitle: one or two sentences.
- Project summary: one or two sentences plus three or four feature labels.
- Project case study: a 3-4 word tagline, three or four short factual paragraphs and two 5-6 word image captions derived from the shipped project. The detail route suppresses the global header, uses an image-only shared-element hero card, and lets paragraphs span the full 50rem content column. Do not invent metrics or outcomes.
- Experience: two or three responsibility bullets.
- About route: three to five paragraphs plus short education/focus/principles entries.
- Avoid generic AI phrasing, inflated claims and duplicated information.

### Motion

- One staged hero entrance
- Border Beam sweep around the primary role label: 1px ring, 10% comet length, 5s linear lap
- Rotating role line
- Static hero artwork after entrance
- One-time fade-and-rise section reveals of 12-18px
- Project image scale up to 1.03 over about 500 ms on hover
- Project link reveal with small fade/translate
- Homepage folder: supplied GlassFolder geometry and dark cobalt-blue art, pointer lean, sheet hover lift, folder opening and escape/outside close
- Project case studies: 650ms shared cover morph through React ViewTransition with a subtle blur bridge
- Dock and button transitions around 150-250 ms
- Native scrolling, no scroll hijacking or large parallax
- Pause off-screen work and validate 60fps on mobile hardware

## 6. Admin Experience

The admin uses the same tokens and typography but a quieter, utility-first layout with no public-site choreography.

- Dashboard: counts, recent drafts, unread messages, security notices
- Settings: identity, hero, contact, SEO and shared section copy
- About: structured biography, education, focus and principles
- Projects: CRUD, draft/published/archived, featured flag, case-study tagline, paragraphs, image captions, two gallery image references, manual reorder, preview
- Experience: CRUD, visibility and manual reorder
- Social links: CRUD and manual reorder
- Media: upload, search, alt text, references, trash and restore
- Messages: read/unread, search, detail, Resend reply and delivery status
- Security: sessions, revoke actions, audit log
- Backup: encrypted export download

All forms use Zod validation, accessible error handling and unsaved-change protection. Draft preview requires authentication.

## 7. Server Boundaries

### Public Reads

Public pages call server-only data functions that read MongoDB directly. Do not expose a general public content REST API.

### Route Handlers

- Better Auth catch-all routes
- `POST /api/contact`
- `POST /api/admin/media/upload`
- `GET /api/admin/backup`
- `GET /api/health`
- Optional signed Resend webhook for delivery events

### Server Actions

Authenticated admin actions perform settings/about/project/experience/social mutations, ordering, publishing, media metadata changes, message replies, session revocation and trash restoration.

Every mutation must authenticate, authorize, validate, apply the database change, write an audit event and invalidate relevant cache tags.

## 8. Caching and Revalidation

Public HTML and data are cached for speed while MongoDB remains authoritative.

Cache tags:

- `site-settings`
- `about-page`
- `projects`
- `project:<id>`
- `experience`
- `social-links`
- `media`
- `github-activity`

Admin mutations call `revalidateTag` and, where necessary, `revalidatePath`. Media changes conservatively revalidate public media-dependent content. Contact messages and admin pages are always dynamic and never publicly cached.

Public pages must render database content in the initial response rather than waiting for client-side fetching.

## 9. Authentication and Security

Implement `docs/security/SECURITY-BASELINE.md` as a requirement, including:

- Password + TOTP + recovery codes
- Database sessions, persistent five-day login cookie, five-day expiry, maximum two active sessions
- Rate-limited login, TOTP, password reset, contact, replies and uploads
- Production Upstash only; local/preview do not receive the production token
- CSRF/origin protection and secure cookies
- Zod validation and plain-text public content
- Admin audit logging
- Upload MIME/magic-byte validation and filename sanitization
- Strict security headers without `unsafe-eval`
- Admin content rendered as plain text only; no untrusted HTML or Markdown renderer
- Strict script CSP, safe URL protocols, safe JSON-LD serialization and CSP violation reporting
- SVG/HTML upload rejection and attachment delivery for PDFs
- Automated XSS, CSRF and injection regression tests
- Vercel Authentication protection for previews
- No admin or mutation endpoints enabled in preview

Route budgets:

- Contact: 3 attempts per 10 minutes per IP; 20 per day per IP; global daily cap
- Login: 5 attempts per 15 minutes per IP/account
- TOTP: 5 attempts per 15 minutes per session/account
- Password reset: 3 requests per hour
- Admin upload: 20 per hour per session
- Admin mutations: 60 per minute per session

Do not block legitimate parallel asset requests. Limits remain route-specific.

## 10. Media, Resume and Backups

- Server uploads only; admin authentication required
- JPEG, PNG, WebP, AVIF and PDF only
- Images up to 10 MB; PDFs up to 20 MB
- Reject SVG and files with mismatched extension/MIME/magic bytes
- Require alt text for images
- Use Next Image optimization for public images
- Serve the current resume through `/resume`
- Referenced media cannot be deleted
- Deletion moves media to trash for 30 days before purge
- User supplies all new media originals; no Cloudinary downloads
- Encrypted `mongodump` script and authenticated admin backup export

## 11. External Integrations

### Resend

- Store every contact message before attempting email
- Send notifications to the configured admin recipient
- Admin replies send through Resend and set `repliedAt`
- Surface notification failure without losing the message
- Verify SPF, DKIM and DMARC before production

### GitHub

- Fetch the last 12 months of public contribution activity for `anmol-devs` without a token
- Cache about six hours under the `github-activity` tag
- Show the interactive blue Contribution Skyline with flat/3D views, keyboard support and legend filtering
- Start the chart flat, auto-raise it to 3D only on the first scroll into view, and preserve the user's 2D/3D choice afterward; only the view toggle changes it later.
- No repository list
- Graceful designed fallback when GitHub is unavailable or its public markup cannot be parsed

### Google Analytics

- GA4 loads only after explicit consent
- Store consent choice with version and timestamp
- No GA in development or preview
- Count accepted and declined consent decisions with a first-party aggregate counter; do not send a GA request when consent is declined
- Show accepted, declined and acceptance-rate summaries in the admin dashboard
- `/privacy` explains analytics and contact-message storage

## 12. Migration

Read the old MongoDB database without modifying it. Create `portfolio_prod` and migrate only:

- Current settings/about copy, rewritten and shortened
- Projects, with technology names mapped to string arrays
- Experience, with technology names mapped to string arrays
- Active social links

Do not migrate:

- Skills
- Achievements
- Admins or credentials
- Contact messages
- Cloudinary media URLs
- Sponsor, testimonial, blog or analytics data

Use placeholders for missing hero, portrait, project covers, logo and resume until the Portfolio Owner supplies final assets.

## 13. Environments and Deployment

Use the free-tier model in `docs/ops/FREE-TIER-ENVIRONMENTS.md`:

- One Atlas M0 cluster with separate production/preview databases and scoped users
- Production-only Upstash
- Production-only admin and media uploads
- Environment-scoped Vercel variables
- Protected preview deployments
- Local development database and in-memory rate limits

Deploy to Vercel preview first. Run production checks, then cut over `builtbyanmol.dev` in one controlled step. Keep the old portfolio available until verification completes.

## 14. Testing and Acceptance

### Unit and Integration

- Zod schemas
- Data mappers and cache tags
- URL validation and text normalization
- Auth, TOTP, recovery, reset and session-limit logic
- CRUD, ordering, publishing, trash/restore and audit events
- Contact storage/reply behavior
- Media validation and reference blocking
- Migration output

### Browser and Security

- Full admin login/TOTP/reset/session-revocation flow
- Unauthorized admin and draft-preview rejection
- Rate-limit and CSRF behavior
- Contact form success/failure paths
- Upload rejection cases
- Preview protection
- Desktop and mobile navigation, dock, forms and consent banner

### Performance and Accessibility

- LCP under 2.5s, INP under 200ms and CLS under 0.1 on representative mobile conditions
- Lighthouse target 95+ for performance, accessibility, best practices and SEO where applicable
- No layout shift from fonts, images or animation
- Keyboard navigation, focus visibility, semantic headings and contrast
- Motion verified at 60fps on real mobile hardware
- Pointer-driven motion writes cached transforms directly; it does not animate inherited CSS variables or read layout every frame.
- Generated folder art, the GitHub canvas and the halftone footer initialise only when near the viewport, and their loops stop when idle, hidden or off-screen.
- Continuous border motion uses a compositor-friendly rotation rather than repainting a registered custom property every frame.
- Remote media passes through the Next.js image optimiser with an explicit Vercel Blob host allow-list; local previews receive local-IP permission only when the configured site URL is local.
- Motion performance is measured on the production build under CPU throttling, including folder hover/open, project morphs, dock drag, page scroll and footer pointer interaction.
- Public-route responsive checks cover 320px through 1920px plus the 520/521, 639/640 and 767/768 breakpoint edges.
- Contact tabs and the seven-column calendar reflow below 360px; tab labels, long emails and calendar cells must never clip.
- Form controls render at 16px on coarse-pointer devices to prevent mobile browser zoom, and the footer reserves fixed-dock clearance inside the safe-area insets.

### Release Gates

- No critical/high security findings
- No broken media references
- Backup and restore verified
- Production and preview data isolation verified
- Old portfolio data remains unchanged
- Final content and links reviewed

## 15. Delivery Phases

1. Scaffold Next.js, TypeScript, Tailwind, Motion, linting and test infrastructure.
2. Implement data models, database connection, validation and seed/migration tooling.
3. Implement Better Auth, TOTP, sessions, rate limiting, audit logging and security headers.
4. Build public data functions, caching, revalidation and API boundaries.
5. Build and visually verify the public home and About routes on desktop/mobile.
6. Build the admin panel and all CRUD/media/message workflows.
7. Integrate Resend, GitHub, GA consent, resume and backup export.
8. Run migration, test suites, security review, performance and accessibility checks.
9. Deploy to protected preview, obtain final media/content, then cut over production domain.

## 16. Required Inputs Before Launch

- Final hero artwork, portrait, logo package, project covers, resume and optional social image
- MongoDB production/preview URIs and scoped users
- Resend API key, verified sender/domain and admin recipient
- Vercel Blob token
- Upstash production Redis URL/token
- GitHub token
- GA4 measurement ID
- Admin email, password and TOTP enrollment
- Final domain/DNS access for cutover
