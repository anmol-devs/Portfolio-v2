# Handoff — Music Player and Live Watch Face Section

Date: 2026-12-09
Repository: `D:\Personal\Projects\Portfolio v2`
Status: planning approved; implementation not started

## Immediate State

- Current branch: `main`
- Latest commit: `04112e9 feat: shift project folder to cobalt blue`
- Working tree was clean when this handoff was written.
- The homepage currently ends with `GitHubSection`; the shared `SiteFooter` is rendered by the public layout.
- No music/watch feature code has been added yet.
- The attempted `npm install music-metadata` was interrupted by the user. It made no committed or tracked dependency change; verify `package.json` and install it when implementation begins.
- No licensed audio or cover files exist under `D:\Personal\Projects\Portfolio Media\music` yet.
- Do not download, scrape, extract, or redistribute copyrighted songs or album artwork from Spotify or other sites.

## Approved Product Direction

Insert a new section after the GitHub activity section and before the footer.

Approved copy:

- Heading: **Good work needs rhythm.**
- Supporting line: **Music keeps me in flow. Time reminds me of the goal.**

Layout:

- Desktop: music player on the left, square live watch face on the right.
- Mobile: music player first, watch face below; no horizontal overflow.
- Match the existing dark portfolio theme, cobalt-blue accent, typography, spacing, and container widths.

## Component References

### Music player

- Reference: `https://21st.dev/@emiralbayrak038/components/music-player-card`
- Live demo inspected: `https://cdn.21st.dev/emiralbayrak038/music-player-card/default/bundle.1795981400643-0c909310-a46c-48ab-926e-d3c056caac18.html`
- Reimplement in the project; do not add a subscription or external component dependency.
- The source demo uses React, Tailwind, Lucide, and Framer Motion. This project already has `lucide-react` and `motion` (`motion/react`); do not add Framer Motion solely for this.

Reference behavior and motion extracted from the demo:

- Album artwork: outgoing/incoming spring with direction-aware `x: ±24`, `scale: 0.9 → 1`, `stiffness: 260`, `damping: 26`.
- Artwork glow: animate opacity and scale over `600ms`.
- While playing: cover scales to `1.08` and rotates subtly between `0, 2, 0, -2, 0` over an 8s repeating loop.
- Track title/artist: `200ms` opacity with `y: ±6`; the title and artist can crossfade as one block.
- Play/pause: scale `0.4 → 1`, opacity `0 → 1`, rotation `-90° → 0°` on entry; reverse direction on exit; duration `180ms`.
- Queue: accordion height/opacity over `250ms` with `[0.4, 0, 0.2, 1]`; items enter from `y: 6` with 40ms stagger.
- Scrubber: thin rail, 14px thumb, `250ms` linear progress position while audio plays; thumb grows while dragging.
- Buttons: small press scales (`0.9` or `0.92`), play button hover `1.04`.

Required player controls and behavior:

- Artwork, title, artist, duration, heart, track count, progress rail, elapsed/remaining time.
- Shuffle, previous, play/pause, next, repeat, expandable queue.
- The three-dot menu becomes an accessible language menu with exactly:
  - `Punjabi Songs`
  - `Hindi Songs`
- Default: Punjabi Songs, first track `Aphrodite`, paused.
- Browser autoplay is prohibited; first playback must follow a user gesture.
- Language switch:
  - Pause safely.
  - Select the first track of the new language.
  - Preserve previous play/pause intent: if it was playing, play the new first track; if paused, remain paused.
  - Animate only the changing player content with a smooth 350ms directional opacity/translate/blur transition. Do not blur the whole card or section.
- Next/previous wrap within the active language playlist.
- Queue shows the selected language’s remaining tracks; selecting one starts it.
- Shuffle and repeat follow the reference states. Repeat cycles `off → all → one`.
- Heart must remain, but with **no background circle**. Keep the track-count pill. Persist liked track IDs in `localStorage`.
- Use one `<audio>` element with `preload="metadata"`; never preload all 15 files.
- If an audio file is missing, show a clear unavailable/disabled state and never claim playback.

### Watch face

- Reference: `https://useplanes.com/components/watch-face`
- Reference is Planes Pro; reimplement it without a paid dependency.
- Square rounded face with fine tick ring, longer 12/3/6/9 markers, numerals, white hour/minute hands, center cap, and a second hand.
- Adapt the reference’s orange second hand to the site’s cobalt-blue accent; do not reintroduce orange.
- Time zone: `Asia/Kolkata` (Jaipur/India time).
- Use `Intl.DateTimeFormat`/`Date` only; no API request.
- Sweep the hands continuously with requestAnimationFrame, update the accessible time label once per second, and suspend updates while the document is hidden.
- Desktop size approximately `280px`; mobile approximately `220px`; preserve exact square proportions.

## Initial Song Data

Preserve the user-supplied names and order. Store data in MongoDB, not in the public UI code.

Punjabi Songs:

1. Aphrodite — Arjan Dhillon
2. Sohniye — Shubh
3. Together — Shubh
4. Todi Na — Amrinder Gill
5. Botlan — Siippyy Gill
6. Ji Madam — Gippy Grewal
7. Tasalli — Amrinder Gill
8. Hijra De Saal — Gagan Kooner

Hindi Songs:

1. Tu Chahiye — Pritam, Atif Aslam
2. Mat Aazma Re — Pritam, KK
3. Maria Maria — Sonu Nigam, Sajid
4. Hamari Adhuri Kahani — Jeet Ganguli, Arijit Singh
5. Guzarish — Satinder Sartaaj
6. Saiyaara — Tanishk Bagchi
7. Tum Ho Toh — Vishal Mishra, Hansika Pareek

The playlist may seed metadata now, but audio-dependent controls must remain safely disabled until licensed files are supplied. Do not fabricate durations or audio URLs.

## Media Sourcing Decision

The user selected: **Provide licensed files**.

- Spotify Premium does not grant permission to download, extract, redistribute, or stream its catalogue through a custom player. Do not use Spotify credentials or scraping to obtain audio.
- Full playable songs and preferred cover images must be supplied by the user and stored outside Git, under the supplied Portfolio Media library.
- Recommended intake structure: `D:\Personal\Projects\Portfolio Media\music` with Punjabi/Hindi audio files, optional sidecar covers, and a manifest mapping each supplied file to the exact track above.
- Preserve original audio masters. Serve the supplied high-quality source directly; only transcode if the format is unsupported by browsers.
- Optimize supplied covers into WebP/AVIF delivery variants through the Media Library.
- If a cover is unavailable, use a restrained in-app fallback cover; do not use Spotify artwork.

## Data Architecture

### `MusicTrack` MongoDB entity

Add `src/server/db/models/MusicTrack.ts` and export it from the model index.

Suggested fields:

- `title: string`
- `artist: string` (join multiple artists with commas)
- `language: "punjabi" | "hindi"`
- `coverMediaId?: ObjectId` referencing `MediaAsset`
- `audioMediaId?: ObjectId` referencing `MediaAsset`
- `durationSeconds?: number`
- `order: number`
- `isPublished: boolean`
- `createdAt`, `updatedAt`

Use validation, unique protection against duplicate `language + title + artist`, and an index for `{ language, isPublished, order }`.

### Section copy

Extend `SiteSettings.sectionCopy` with:

- `musicTitle` defaulting to `Good work needs rhythm.`
- `musicIntro` defaulting to `Music keeps me in flow. Time reminds me of the goal.`

Fallbacks must work for an existing database document that does not yet contain these fields. Update the settings admin form, schemas, form parsing, and save action.

### Public view types

Add to `src/features/public-home/types.ts`:

- `MusicLanguage = "punjabi" | "hindi"`
- `MusicTrackView` with id/title/artist/language/duration/cover/audio URL
- `MusicPlaylistView` with language/label/tracks
- Add `music: readonly MusicPlaylistView[]` to `HomePageData`
- Extend `SectionCopyView` with music title/intro

## Media Architecture

Extend `MediaAsset`:

- `MediaKind = "image" | "document" | "audio"`
- allowed audio types: `audio/mpeg` and `audio/mp4` (MP3 and M4A)
- optional `durationSeconds`
- extend storage key folder mapping to `audio`
- extend `MediaAdminData` and Media Library display with audio icon/open/download/duration
- update `src/server/media/references.ts` so MusicTrack cover/audio references prevent trashing

### Audio upload

Do not route large audio through the existing `/api/admin/media/upload` endpoint. Vercel request bodies are limited to 4.5MB by default.

- Add an authenticated direct client-upload route, e.g. `/api/admin/media/blob-upload`, using `handleUpload` from `@vercel/blob/client`.
- Require admin session and 2FA.
- Restrict same-origin requests, rate limits, audio MIME types, safe path and 25MB maximum.
- After the browser upload returns, register/validate the Blob via `head()` in an authenticated server action/route before creating the `MediaAsset`.
- Avoid relying exclusively on `onUploadCompleted` callbacks for local development; the browser can call a registration action after upload.
- Add a separate audio uploader in `/admin/media`; image/PDF upload remains unchanged.
- Add `music-metadata` for duration extraction in the seed/import path. It was not installed because the install was interrupted.

## Admin CRUD

Add `/admin/music`:

- List grouped/filterable by language, with order, title, artist, duration, publication, cover/audio availability, updated date.
- Create and edit forms with title, artist, language, cover media, audio media, order, published state, and calculated duration.
- Move-up/down actions within a language.
- Delete/archive with confirmation and audit logging.
- Add `Music` to admin navigation.
- Add music queries, schemas, form parsers, server actions, types, cache invalidation, and `requireAdmin` protection consistent with existing entities.

Add cache infrastructure:

- `PORTFOLIO_CACHE_TAGS.music`
- `PortfolioContentKind` includes `music`
- invalidation maps include `music`, and media invalidation also refreshes music
- `getHomePageData()` fetches music playlists alongside current data

## Seed/Import Command

Add an idempotent command such as:

- `npm run db:music:seed`
- `npm run db:music:seed:apply`

Responsibilities:

- Create/update the 15 metadata records in the supplied order.
- Upload licensed audio and cover files only when present.
- Parse exact audio duration with `music-metadata`.
- Reuse existing MediaAssets by checksum to avoid duplicate Blob uploads.
- Preserve previously uploaded media.
- Report missing audio/cover files clearly.
- Do not delete existing tracks automatically unless explicitly requested.

Until files exist, seed published metadata with no audio and let the UI show the disabled playback state. The section must still render for visual review.

## Public Placement and Layout

- Add the new section to `src/app/(public)/page.tsx` after `GitHubSection`.
- Use `PublicContainer` and the existing site spacing/typography system.
- Use an `h2` in the established display/serif style for the approved heading.
- Desktop grid: player column left, watch column right; align the watch face vertically with the player card.
- Mobile: single column, player first, watch second.
- Keep section height compact; no oversized empty space and no horizontal overflow.

## Suggested Files to Add/Modify

Add:

- `src/server/db/models/MusicTrack.ts`
- `src/server/admin/music/{actions,queries,schemas,types}.ts`
- `src/app/(admin)/admin/music/page.tsx`
- `src/app/(admin)/admin/music/new/page.tsx`
- `src/app/(admin)/admin/music/[id]/edit/page.tsx`
- `src/features/admin/music/components/{music-track-form,music-tracks-table}.tsx`
- `src/app/api/admin/media/blob-upload/route.ts`
- `src/features/admin/media/components/audio-upload-form.tsx`
- `src/features/public-home/components/music-watch-section.tsx`
- `src/features/public-home/components/music-player-card.tsx`
- `src/features/public-home/components/live-watch-face.tsx`
- `scripts/seed-music.ts`
- Unit/E2E tests and any small pure helpers.

Modify:

- `src/app/(public)/page.tsx`
- `src/server/db/models/{MediaAsset,SiteSettings,index}.ts`
- `src/server/portfolio/{queries,cache-tags,invalidate}.ts`
- `src/server/media/{validation,references,types}.ts`
- `src/server/admin/content/{types,schemas,form-data,queries,actions}.ts`
- `src/app/(admin)/admin/layout.tsx`, settings form, and media page
- `src/features/public-home/types.ts`
- `package.json`/lockfile for `music-metadata`
- Tests and operations documentation

## Accessibility and Performance Requirements

- Language menu: button with `aria-haspopup`, `aria-expanded`; `role="menu"`/`menuitemradio` or a semantic select alternative; Escape and outside-click close.
- Queue button and list: accessible expanded state and item labels.
- Progress: keyboard-operable slider with current/total aria values.
- All controls at least 44px touch target; focus-visible styles consistent with site.
- Cover images use `next/image` with correct `sizes`; thumbnails are small.
- No all-track audio preload.
- Only animate transform/opacity/filter on the small changing content; avoid layout thrashing and full-section blur.
- Use one interval for the watch, hidden-tab pause, and avoid hydration mismatch by initializing time after mount or rendering a stable shell.
- Follow the project-wide motion-enabled policy; no reduced-motion variant was requested.

## Tests and Acceptance

Unit:

- MusicTrack validation and duplicate keys
- music playlist grouping/sorting
- default Punjabi track and next/previous wrapping
- shuffle/repeat state logic
- duration formatting
- watch time formatter against fixed timestamps
- media reference tracking for cover/audio
- seed idempotency/missing-file reporting

Playwright:

- section order after GitHub and before footer
- default Punjabi/Aphrodite paused state
- language menu, switch transition, and Hindi first track
- play/pause/next/previous/queue/progress/like/repeat
- heart has no circular background
- watch face shows India time and updates
- no audio request before play (use a mocked tiny audio fixture)
- missing-audio disabled state
- keyboard menu/slider operation and Escape/click-outside
- desktop/mobile layout and no horizontal overflow
- axe serious/critical checks

Final:

- `npm run check`
- focused Playwright tests
- `npm run build`
- `graphify update .`
- desktop/mobile visual review in the real browser
- inspect `git status`, stage only intentional source/tests/docs
- commit and push when complete, unless the user says otherwise

## Rules for the Next Agent

- Read `AGENTS.md`, `.agents/skill-ecosystem.yaml`, and `.agents/SKILL-ROUTING.md` first.
- Do not use `ui-ux-pro-max`.
- Follow repository hygiene: no generated media, browser profiles, logs, screenshots, `.next`, `node_modules`, `graphify-out`, test output, or TypeScript caches in Git.
- Never change the existing approved Crodonian project images or the cobalt folder palette while implementing this feature.
- Do not alter the existing song wording, artists, or order unless the user explicitly changes them.
- Do not download copyrighted audio or cover art.
- If licensed files are still absent, finish the complete implementation and seed metadata, leaving audio disabled cleanly; do not fake playback.
- The user has requested commit and push after each completed work item.

## New-Chat Starter Prompt

Use this prompt in the new chat:

> Continue implementation in `D:\Personal\Projects\Portfolio v2` from `docs/handoffs/MUSIC-WATCH-SECTION-HANDOFF.md`. Read the full handoff, `AGENTS.md`, `.agents/skill-ecosystem.yaml`, and `.agents/SKILL-ROUTING.md` before changing code. Treat the handoff and approved plan as authoritative and do not reopen settled design decisions. Implement the complete music-player and live-watch section, MongoDB/admin media/data architecture, licensed-audio intake path, caching, accessibility, and tests described there. Do not download copyrighted audio or artwork; if licensed files are not present, seed the 15 track records and leave playback cleanly disabled for later file attachment. Follow repository hygiene, run the specified checks and production build, verify desktop/mobile rendering, then commit and push when complete. Start by checking `git status` and reading the handoff; do not redo unrelated portfolio work.
