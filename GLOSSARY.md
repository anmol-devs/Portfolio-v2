# Portfolio Glossary

## Portfolio Owner

Anmol Singh, the single person whose identity, work history, projects, skills and contact information the portfolio represents.

## Visitor

A recruiter, hiring manager, engineer, founder or other person viewing the public portfolio.

## Admin

The trusted portfolio owner acting through an authenticated management interface. The Admin is not a public user role.

## Admin Panel

The authenticated area used to create, edit, reorder, publish, archive or delete portfolio content and manage uploaded media, the resume and contact messages.

## Admin Session

A short-lived authenticated browser session belonging to the single Administrator. At most two sessions may be active at once, and either the Administrator or security policy can revoke them.

## Admin Audit Log

An append-only record of sensitive administrator activity, including authentication events, content mutations, media deletion, password changes and session revocation. It never contains plaintext passwords, session tokens or secret values.

## Analytics Consent Decision

A visitor's explicit choice to accept or decline optional Google Analytics. The decision is stored as an aggregate first-party count without sending analytics data to Google when declined.

## Hashed-IP Visitor Counter

A separate privacy-conscious visitor metric that stores only a salted HMAC of the request IP, never the raw address. It measures approximate unique IPs, not necessarily unique people.

## Portfolio Content

Any public-facing information that may change over time, including profile details, hero and about copy, projects, experience, skills, achievements, certifications, social links, contact details, resume metadata and media references. Portfolio Content is stored in MongoDB and must not be hardcoded into components.

## Published Item

Content approved for public display. It may appear on the portfolio or a public detail page.

## Draft Item

Content saved in the Admin Panel but not approved for public display.

## Archived Item

Content retained for record-keeping but intentionally hidden from public display.

## Project

A portfolio work item with a title, summary, optional case-study body, media, technology relationships, links, status and ordering information.

## Experience

A work or education entry with organisation, role, dates, location, description and optional technology relationships.

## Achievement

An award, certification, milestone or other credential with issuer, date, description and optional verification link.

## Skill

A named technical capability grouped by category and optionally assigned a proficiency level. A Skill may be referenced by Projects and Experience entries.

## Social Link

An external profile controlled by the Portfolio Owner, such as LinkedIn, GitHub or X, with an active state and display order.

## Media Asset

An image or document uploaded through the Admin Panel. Public delivery must use a stable URL and optimized CDN delivery where possible.

## Resume

The current public PDF document used by visitors to review the Portfolio Owner's professional background. Only one resume is current at a time.

## Contact Message

A visitor's submitted name, email, optional subject and message. It is stored for administration and also triggers an email notification through Resend.

## Reference Direction

The approved visual and interaction direction derived from the two supplied references. The primary reference owns identity and interaction character; the secondary reference contributes supporting information architecture, status cues and proof patterns. References are inspiration, never content or asset sources to copy.

## Public Portfolio Page

A visitor-facing page that renders Portfolio Content. Its rendering may be cached for performance, but its source of truth remains MongoDB.

## Public Theme

The dark editorial visual system derived from the primary reference. It uses solid near-black surfaces, thin neutral borders, warm-white text and sparse orange accents. Gradients are prohibited. Version one does not include a light theme.

## Bottom Dock

The persistent primary navigation used on desktop and mobile. It contains exactly Home, Projects, Resume, Contact and About. Resume is a direct document action rather than a page section. Experience and GitHub Activity remain on the home page but are not included in the dock.

## Hero Artwork

The dominant visual asset in the hero. A temporary original composition will be used until the Portfolio Owner supplies the final artwork.

## Selected Projects

The portfolio's primary proof section, showing database-managed project entries and their technology badges, live links and repository links.

## About / Now

The dedicated `/about` route containing the extended biography, education, current focus and working principles. The home page keeps only concise personal positioning in the hero and does not contain a separate About section.

## GitHub Activity

A dashboard-style proof module showing only the Portfolio Owner's 12-month contribution heatmap. It does not list repositories and is not a generic skills section.

## Technology Badge

A technology name attached directly to a Project or Experience entry. Technology badges are not a standalone Skills catalogue.
