# Admin Content Management

## Implemented

- Shared authenticated mutation boundary with same-origin checks, per-session rate limiting, safe audit logging and public cache invalidation.
- Site Settings editor for identity, hero copy, rotating roles, hire-link label, contact details, search metadata and section labels including Tech Stack.
- Tech Stack CRUD for labels, supported brand icons, visibility and ordering.
- Homepage About Section editor for the section heading and two rich-text paragraphs, backed by SiteSettings.
- Projects list with draft, published and archived states.
- Project create/edit forms for categories, public Live/Building state, active-media covers, summaries, features, technologies, optional links and featured state.
- Project ordering controls, permanent deletion with confirmation, and audit events for create, update, reorder and deletion.
- Experience CRUD with date validation, current-role handling, visibility, contribution/technology labels, ordering and deletion.
- Social Links CRUD for LinkedIn, GitHub and X with activity state, unique-platform validation, ordering and deletion.
- Media library with authenticated uploads, magic-byte validation, alt text, references, search, trash and restore.
- Music CRUD for the supplied Punjabi and Hindi playlists, active cover/audio selection, calculated duration, publication, ordering and deletion with media preserved.
- Dedicated direct-to-Blob audio upload for MP3/M4A up to 25 MB, separated from the 4 MB image/PDF server route and protected by admin 2FA, same-origin checks and rate limiting.
- Media Library audio cards expose duration, inline/download access and music reference protection from trash.
- All supplied hero, portrait, resume and project-cover assets uploaded and referenced; project covers render through Next.js image optimization.
- Public hero media is resolved from active MediaAsset records with the `media` cache tag.
- Contact inbox with delivery state, read/unread state, search and Resend replies.
- Contiguous order normalization after reorder/delete operations.
- Server-side Zod validation, safe URL protocols, duplicate-slug handling and unsaved-change warnings.

## Content Flow

1. An authenticated admin submits a Server Action.
2. The action checks the request origin, confirms a TOTP-backed session and applies the admin mutation rate limit.
3. The form is validated before MongoDB is changed.
4. The write is saved with Mongoose validation.
5. A safe audit event records the actor, action, target and hashed request metadata.
6. Relevant public cache tags and routes are invalidated immediately.

Settings changes refresh both routes under the public layout. Homepage About changes refresh the home route and public layout cache. Project, Experience, Music and Social Link changes refresh the home route and their management lists. Hero media reference changes invalidate the `media`, `site-settings`, `projects`, `music` and public layout caches.

## Music Lifecycle

- Published: included in the active language playlist in database order.
- Unpublished: retained in admin, excluded from the public playlist.
- Missing audio: metadata still renders publicly, but play, progress and queue selection remain disabled until an active audio MediaAsset is attached.
- Delete: removes the MusicTrack record after confirmation; its cover and audio remain available in the Media Library.

## Project Lifecycle

- Draft: editable in admin, excluded from public queries.
- Published: included on the public home page.
- Archived: retained in admin, excluded from public queries.
- Delete: permanently removes the database record after an explicit confirmation.

## Remaining Management Work

- Dashboard content analytics and authenticated backup export.
- Assigning hero artwork, hero portrait and resume media references from the admin forms.
