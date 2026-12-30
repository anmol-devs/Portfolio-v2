# Admin Panel Requirements and Delivery Record

Status: complete
Started: 2026-12-16
Verified: 2026-12-17
Reference: https://21st.dev/@codeandchill/components/corbel-sales-dashboard

This document is the authoritative implementation checklist for the portfolio admin panel. It records the approved product decisions, data contracts, public-site invariants, migration rules, and verification gates. Update the status checkboxes as work lands and never reopen settled decisions without explicit user direction.

## Non-Negotiable Public-Site Invariants

- The public website's design, layout, spacing, composition, animation, copy defaults, and section order remain unchanged.
- Admin changes may only drive the existing public content, social links, resume, project selection, music selection, inquiry collection, and invisible analytics collection.
- Existing homepage copy and automatic highlight defaults must render identically after the rich-text migration.
- Adding the first-party analytics beacon must render no DOM, shift no layout, load no cookie/banner, and change no CSP behavior.
- Book a Call must keep its existing calendar, motion, details step, and booked confirmation appearance; only the final submission becomes a real persisted inquiry.
- Repository hygiene applies: no generated media, screenshots, logs, `.next`, test output, or caches in Git. Uploads go through the existing Vercel Blob pipeline.

## Confirmed Product Decisions

- Analytics source: first-party aggregate counters only. No cookies, persistent visitor IDs, raw IP storage, third-party analytics, or public consent banner.
- Highlight styles: only the site's existing brighter-ink emphasis and dashed underline. No bold or italic marks are introduced into the public visual system.
- Default music: one published default track. The public player opens that track's language playlist and selects that track first, paused; fallback is the first published track.
- Double approval: every destructive delete uses a two-step review plus exact-title confirmation backed by a short-lived server-signed approval token. Publishing/visibility toggles and trash restore remain single-step.

## Reference Direction and Skill Ownership

- Primary visual owner: `design-taste-frontend`, implementing the supplied Corbel reference direction with the portfolio's existing dark palette and typography.
- Motion support: `animate` and `animation-performance`. Reuse `motion` and `lucide-react`; add no chart, rich-text, or animation dependency.
- Platform support: `modern-web-guidance` for accessibility, responsive behavior, and web performance.
- Translate the reference into the site's visual language: dark warm-neutral canvas, raised neutral tiles, one matte near-black feature tile, paper/ink active pills, Geist headings and metrics, Poppins body/form copy, Geist Mono labels, no gradients or light-mode switch.
- Reference shell: brand header, centered pill navigation, floating icon rail on desktop, mobile scrollable pill navigation plus More menu.
- Reference motion: shared-layout sliding pill indicators, 30–80ms staggered card entrances, rolling digit counters, short spring hover/press feedback, animated chart bars/arcs/tooltips, no continuous decorative loops or scroll hijacking. Follow ADR 0002's motion-enabled policy and ADR 0003's single motion library.

## Navigation and Admin Information Architecture

- Top pill navigation: Dashboard, Analytics, Inquiries, Projects, Experience, Feedback, Music.
- Floating tool rail: Settings, Media Library, About Section, Security, Backup, View Site.
- Header right side: unread inquiry status, public-site link, account menu with sign out/security access.
- Auth, reset-password, setup-2FA, and verification pages remain focused outside the dashboard shell and keep existing auth/security behavior.
- Retire standalone Social Links and Tech Stack from primary navigation. Social links move into Settings; preserve stored Tech Stack data and redirect legacy routes safely. Redirect `/admin/messages` to `/admin/inquiries` and `/admin/social-links` to `/admin/settings?tab=social`.

## Shared Data Contracts and Migrations

### Rich text

- [x] Shared `RichText` type is an array of `{ text, marks }` spans where `marks` is any combination of `emphasis` and `underline`.
- [x] Normalization merges adjacent equal-mark spans, trims edges, collapses whitespace for persistence, and rejects unsafe/unknown marks.
- [x] Rich-text rendering uses React spans only, never raw HTML or Markdown, mapping `emphasis` to the existing brighter-ink style and `underline` to the existing dashed-underline style in the active public context.
- [x] Inline editor supports selection-based Highlight, Dashed underline, Clear formatting, Ctrl/Cmd+B, Ctrl/Cmd+U, plain-text paste, keyboard access, and live styled editing.
- [x] Legacy plain strings remain mirrored for compatibility. Read-time normalization preserves current automatic highlights until an explicit rich value is saved.
- [x] Idempotent backfill populates homepage About/Projects copy, Music intro marks, and project tagline/paragraph/caption marks without overwriting existing values; legacy AboutPage records remain migration-only.

### Settings, links, and resume

- [x] `SiteSettings` adds homepage About title and two rich paragraphs, Projects two rich paragraphs, and rich Music intro storage. Defaults reproduce the current copy and highlight marks exactly.
- [x] Remove dead controls from the admin UI while keeping legacy stored fields compatible. Expose only fields that drive the rendered public site: identity/hero, availability, contact email/phone/notes, section titles actually rendered, homepage rich copy, music title/intro, resume, hero media, and SEO.
- [x] Public contact email is labeled Gmail/public contact email and remains the notification fallback when `CONTACT_NOTIFICATION_EMAIL` is not set.
- [x] Core LinkedIn, GitHub, and X links are editable in Settings with active state. Other URLs support multiple labeled custom links with order, active state, and double-approved removal; public rows use a generic external-link icon after core icons only when active.
- [x] Settings supports uploading or selecting a PDF resume from the validated Media Library pipeline, updates resume media/filename/timestamp, and allows removing the resume reference without deleting the library asset.
- [x] Settings supports selecting/uploading hero artwork and portrait images; public queries continue to ignore inactive/missing media.

### Projects and homepage selection

- [x] Project editor covers listing metadata (title, slug, category, summary, features, status, launch state, GitHub URL) plus detail hero tagline rich text, live URL, hero image, two required gallery images with individual rich captions, an optional third gallery/poster image with caption, 3–4 rich paragraphs, and 3–4 technologies.
- [x] Inline image picker supports uploading a validated image with required alt text or selecting an active image from the library, with preview.
- [x] Published projects require 3–4 paragraphs, two gallery images, two captions, and 3–4 technologies; drafts remain flexible.
- [x] Homepage selection uses existing `isFeatured` semantics: only published projects may be selected, at most three, server-enforced; selecting order follows project order. Unpublishing/archiving clears selection. The homepage folder continues to show the selected published projects in order.
- [x] Media reference protection includes project gallery images in addition to covers, hero media, resume, and music media.

### Experience, media, security, backup

- [x] Experience remains full CRUD for company, role, dates/current, location, overview, contributions, technologies, visibility, and order, redesigned in the new shell with double-approved delete.
- [x] Media Library retains magic-byte validation, alt text, references, search, trash/restore, image/PDF upload, and direct audio upload. Moving media to trash uses double approval.
- [x] Security retains 2FA-protected sessions, password change, recovery codes, session revocation, audit log, and same-origin/rate-limit/audit boundaries.
- [x] Backup route remains available in the new shell without weakening existing behavior.

### Inquiries

- [x] `ContactMessage` gains `type: "direct_contact" | "book_call"` (legacy default direct) and optional booking `{ date, time, timezone: "Asia/Kolkata" }`.
- [x] Contact API validates a discriminated payload; Direct Contact keeps its existing fields and behavior.
- [x] Book a Call validates name/email, selected date within the rolling 40-day Asia/Kolkata weekday window (not today), and an allowed time slot; it stores the inquiry, sends a typed Resend notification, and only enters the existing booked confirmation after success.
- [x] Public Book a Call/Direct Contact default visuals, spacing, tabs, calendar, and motion stay unchanged.
- [x] `/admin/inquiries` has summary counts, All/Book a Call/Direct Contact type filters, unread/replied/search filters, detail view with type-aware content, mark read/unread, Resend reply, and double-approved delete.

### Music

- [x] Add `MusicLanguage` collection with unique slug key, label, visibility, and order. Seed/migrate Punjabi Songs and Hindi Songs preserving order; admin can add future languages such as English, reorder, hide, edit label, and double-approved delete only when no tracks remain.
- [x] Remove fixed `punjabi`/`hindi` runtime enums from tracks, public playlists, and player logic. Existing `MusicTrack.language` stores the language key string for seamless compatibility.
- [x] `MusicTrack` adds a single global published default track (`isDefault`) and uploaded LRC filename. Changing default atomically clears the previous default; unpublishing/deleting the default clears it; public falls back to the first published track.
- [x] Track form supports cover upload/select, direct-to-Blob MP3/M4A upload/select, and `.lrc` file upload. Duration is read-only and always derived from the uploaded audio file, never hardcoded or user-entered.
- [x] LRC parsing validates timed lines, shows line count/first/last preview and warnings, stores sorted lines, omits lines beyond `duration + 1s` when duration is known, derives `hasLyrics`, and supports removing lyrics.
- [x] Music admin lists language readiness/track counts, default selection, publication, audio/lyrics/cover badges, ordering, and create/edit/delete.

### Feedback

- [x] Feedback entries store required trimmed `authorName` (1–100), optional `authorRole`/`authorCompany` (up to 120), mirrored plain `quote` plus required rich `quoteRich` (10–600 plain-text characters using the existing emphasis/underline marks, at most 240 spans), optional active image `avatarMediaId`, `isVisible` default true, `order` min 0, and timestamps; indexes cover visible ordering and avatar references.
- [x] `/admin/feedback` provides visible/hidden counts, desktop table and mobile cards with author/avatar/quote preview, visibility badge, up/down ordering, edit links, and New feedback action.
- [x] `/admin/feedback/new` and `/admin/feedback/[id]/edit` provide Author, Publishing, rich Quote (`RichTextEditor` with emphasis/dashed-underline marks), and optional Avatar (`MediaPickerField` with preview/upload/select) panels, save feedback, unsaved-change protection, metadata, and edit-page double-approved deletion.
- [x] Server validation checks active-image avatar references, create appends order, reorder swaps adjacent entries and normalizes gaps, delete normalizes remaining order, and create/update/reorder/delete write audit events.
- [x] Cache invalidation refreshes `/` for feedback changes, and media invalidation refreshes feedback. Media Library reference protection includes `Feedback avatar: <authorName>` so in-use avatar media cannot be trashed until the feedback entry changes or is deleted.
- [x] The public homepage adds `#feedback` after Music & Live Watch with fixed `Kind words` heading, admin-managed populated cards, or the animated empty state with folder and heart motion. The empty state pairs four numbered Geist-only feedback questions on the left (no extra heading, copy, dividers or lines) with the folder/copy/CTA shifted to the right on desktop (`md+`), and puts the questions above the folder block on mobile. CTA remains a visual no-op pending an approved submission flow.
- [x] Mobile-only music sizing scales `[data-music-player]` by `zoom: 0.9` below 640px, keeping desktop/tablet layout unchanged while preserving centered proportions and the 220px watch below.

### Analytics and dashboard

- [x] `AnalyticsDaily` stores aggregate page views by Asia/Kolkata date + normalized public path, device class, referrer class, and four six-hour IST time slots. No PII, cookies, or persistent identifiers.
- [x] `POST /api/analytics/pageview` validates small JSON payloads, allow-lists public routes, classifies referrers server-side, uses dedicated rate limiting, honors GPC/DNT, filters bots, and returns no-store.
- [x] Invisible `PageViewBeacon` renders null in the public layout, runs only in production, skips automated/hidden/prefetched pages, and adds no layout or CSP change.
- [x] Dashboard maps the Corbel bento hierarchy to real metrics: 7/30/90-day pill tabs; four KPI tiles (published projects, page views, inquiries, response rate) with rolling numbers/deltas/mini visuals; 0–100 Site Readiness semicircle gauge; 12-month selectable page-views chart with year toggle, average line, tooltip details, and prior-year comparison; 7×4 page-views-by-time heatmap; traffic-sources donut with legend; honest empty states.
- [x] Site Readiness uses five equal 20-point checks: three homepage projects, resume configured, hero artwork + portrait, active core social links, and playable default music. Lowest incomplete item supplies explanatory copy and fix link.
- [x] `/admin/analytics` provides 7/30/90/365-day views with daily traffic, top pages, traffic sources, device split, inquiry type/funnel/response metrics, reusing the same components.
- [x] Dashboard/Analytics queries are authenticated, dynamic, non-cached, and unit-tested for date buckets, trends, aggregation, and readiness scoring.

### Double-approval deletion

- [x] Shared deletion dialog: trigger opens review step with entity/consequences; first approval requests a short-lived server-signed token bound to actor/entity/version; final step requires typing the exact entity title and verifies token, title, and unchanged version.
- [x] Applies to projects, experience, feedback, music tracks/languages, custom URLs, inquiries, and moving media to trash. Every delete writes an audit event and invalidates relevant caches.

## Delivery Order

1. Requirements document, rich-text foundation, migration-compatible schema contracts, double-approval primitive.
2. Models, admin queries/actions, validation, analytics aggregation, contact/book-call integration.
3. Public integrations preserving exact defaults and layout.
4. Admin shell, reference-matched dashboard and analytics.
5. Settings, inquiries, projects, experience, music, media/security/about workflows and responsive polish.
6. Unit/integration/Playwright coverage, public visual regression, production build, Graphify update, and final hygiene review.

## Verification Checklist

- [x] `npm run check` passes.
- [x] Unit tests cover rich text, schemas, ordering/homepage selection, booking validation, LRC, languages/default, deletion tokens, analytics aggregation/readiness, and media references.
- [x] Focused Playwright suites cover admin shell/dashboard motion and charts, settings rich copy/social/resume, inquiries types, projects/homepage selection, experience, dynamic music/LRC/default, double-approval rejection/success, and public flows.
- [x] Public visual/DOM regression at desktop and mobile confirms unchanged `/`, `/projects`, `/projects/[slug]`, `/contact`, and `/resume` design/layout, with the standalone `/about` route removed.
- [x] Responsive and accessibility verification at 1440, 1024, 768, 390, and 320px, including axe serious/critical checks and keyboard operation.
- [x] `npm run build` passes.
- [x] `graphify update .` completes after source/docs changes.
- [x] Fresh browser screenshots reviewed; `git status` shows only intentional source/tests/docs with no temp/generated/media files.

## Implementation Log

- 2026-12-16: Requirements and plan captured; implementation started.
- 2026-12-16: Rich-text storage/editor/rendering, schema migrations, double-approval tokens, dynamic music languages/default tracks, typed inquiries, aggregate analytics, admin shell/dashboard/analytics, and public integrations implemented.
- 2026-12-17: Verification completed: `npm run check` (113 unit tests), `npm run build`, authenticated admin Playwright suite, public/music/contact/security/scroll-fade Playwright suites, responsive overflow and axe checks at 1440/1024/768/390/320px, and fresh desktop/mobile screenshot review.
- 2026-12-17: `db:admin:backfill:apply` ran idempotently on `portfolio_dev` (rich copy backfill, legacy social index replacement, Aphrodite restored as the seeded default track). Note: the two existing published legacy projects StayWise.ai and Intervor AI still carry five technologies and will require trimming to four the next time they are edited under the 3–4 rule.
- 2026-12-18: Final reference-fidelity and responsive audit polish: scoped raised admin surfaces, centered desktop/tablet navigation, keyboard and auto-centered segmented tabs, reference KPI hover/roll motion, balanced dashboard gauge/chart rows, mobile 2×2 KPI cards, mobile Experience cards, server-side Media Library pagination and search, 320px overflow hardening, double-approval dialog focus trapping, and accessible pagination. Re-verified with a 126-view real-browser layout audit (0 overflow, 0 collisions, 0 hidden active tabs), 43/43 live interaction checks, `npm run check` (113 unit tests), full Playwright suite (162 passed, 20 expected skips), expanded axe sweep, `npm run build`, and `graphify update .`.
- 2026-12-19: Removed the standalone `/about` public route while keeping the homepage About section unchanged. The admin About Section editor now updates the homepage heading and two rich paragraphs on SiteSettings, and duplicate About controls were removed from Settings.
- 2026-12-19: Replaced every admin select and header menu with shared smooth dropdown primitives using spring-morphed containers, delayed list reveals, staggered items and shared-layout active indicators.
- 2026-12-24: Added admin-managed Feedback end to end: validation, rich quote editor, optional active-media avatar with reference protection, CRUD/reorder/visibility actions, cache invalidation, double-approval deletion, responsive admin list/cards, primary navigation entry, and the public `Kind words` homepage section with the reference folder/heart empty state and populated rich-text cards. Also applied the 10% proportional mobile-only music player scale while preserving desktop/tablet geometry and the music-first/watch-below mobile order.
- 2026-12-24: Replaced user-facing Testimonial terminology and routes with Feedback: `/admin/feedback` list/new/edit routes with redirects from the old admin paths, Feedback navigation/headings/forms/messages, `#feedback` homepage anchor, Feedback empty-state copy and CTA, audit labels, and `Feedback avatar` media references.
- 2026-12-26: Created JECRCGo as a draft project in `portfolio_dev` (`6b2ff9dfee40e9a16ce0a6c4`) with category "University transit system", three case-study paragraphs using selective emphasis and dashed-underline highlights, four features, four technologies, and no live or GitHub URLs. Cover and gallery images are pending user direction. When images are approved and the project is published, set the homepage folder order to Crodonian, JECRCGo, OutPresence and unfeature StayWise while keeping it published.
- 2026-12-26: Implemented every non-image part of the JECRCGo entry. Published it with launch status Building, no live or GitHub URLs, and no media assets. Homepage folder order is now Crodonian (0), JECRCGo (1), OutPresence (2); StayWise is published and unfeatured (3), and Intervor is unfeatured (4). While JECRCGo has no images, its detail page hides the gallery section, the hero cover uses the title fallback, the projects index hover card shows the title, and the Selected Work sheet uses a labelled text fallback.
- 2026-12-26: Attached the two approved JECRCGo gallery images with captions. Driver operations (`6b34d5f78d63ba64435a5fdd`): "Driver duty, live telemetry and issue reporting". Student experience (`6b34d5fc8d63ba64435a5fde`): "Student routes, live map and digital bus pass". Raw JPGs and 2400 × 1800 PNG/WebP masters are archived under `D:\Personal\Projects\Portfolio Media\generated\jecrcgo-2026-12\source`. The detail page now renders its gallery section; the hero cover, live URL and GitHub URL remain pending.
- 2026-12-26: Created and attached the JECRCGo hero cover (`6b3512a5cd5ec5daa10bd2a8`), an outline vector rendering of the exact bus mark inside a crimson campus route loop with stop nodes and a destination pin on a warm gray technical background. The 2400 × 1500 SVG, PNG and WebP masters are archived under `generated\jecrcgo-2026-12\source\jecrcgo-main-artwork.*`. JECRCGo now has cover and gallery imagery; live URL and GitHub URL remain omitted.
- 2026-12-30: Replaced the Intervor AI project imagery with a complete three-image set. Uploaded and linked cover `6b353838dd53ff55e553715e` (derived brand-mark technical artwork) and gallery `6b35383bdd53ff55e553715f` / `6b35383ddd53ff55e5537160` (real-UI live interview room and code-execution/AI-evaluation compositions; existing captions and rich captions preserved). Previous media records remain stored and unreferenced. Masters, references, scripts, and the anti-AI-slop brief are archived under `D:\Personal\Projects\Portfolio Media\generated\intervor-2026-12`.
- 2026-12-30: Refined the Intervor AI imagery after visual review. Replaced the cover with a bolder 940 px mark and thicker linework for better clarity at card size (`6b35437499bf9de44aea52d1`), and replaced the second gallery image with a single clean dashboard evaluation view showing Average Readiness 82/100, Sessions Completed 24 and the Skill Performance Radar (`6b35437999bf9de44aea52d2`) so it no longer repeats the coding workspace. Updated the second caption and rich caption to "Skill radar and AI evaluation". The first gallery image (`6b35383bdd53ff55e553715f`) is unchanged; all previous media records remain stored and unreferenced.
