# Public Portfolio Design Direction

## Reference Hierarchy

- Primary reference: `https://mohanx.in/`
- Secondary reference: `https://www.akoder.xyz/`
- The primary owns visual identity, layout rhythm, hero character and interaction personality.
- The secondary contributes information structure, compact status treatments, annotations and proof patterns.
- References are inspiration only. Do not copy artwork, copy, icons, layouts or branded components.

## Theme

- Dark editorial base.
- Solid near-black surfaces, thin neutral borders and sparse orange accents.
- Gradients are prohibited everywhere, including content, controls and decorative visuals.
- No complete light theme or theme toggle in version one.

## Typography

- Display and editorial accent: Instrument Serif, including italic. The hero name is the only serif-italic element in the hero.
- Body and interface: Poppins across the rest of the site.
- Hero interface: Geist Sans for the role line, rotating roles, tagline, availability state, hire link and social row.
- Small technical metadata: Geist Mono, used sparingly.
- Self-host through Next.js font loading. Do not request fonts from Google at runtime.

## Home Hero

- The public header is hidden on `/`; the five-item dock remains visible.
- The hero content column exactly matches the inner Tech Stack and Projects width at every breakpoint. On desktop this is the shared 760px content column; the artwork keeps its 1000:442 aspect ratio, uses a 16px radius and remains fixed after its one-time entrance.
- Artwork and identity copy rise approximately 18px into place over 500ms. No gradient is used.
- A 160px circular portrait overlaps the artwork's lower-left edge. Mobile centers a 140px portrait below a 16:9 artwork frame.
- The availability pill sits below the artwork's right edge on desktop and centers on mobile. Its green status dot emits a one-second expanding pulse.
- Identity copy aligns to the artwork's left edge. The name uses Instrument Serif italic; every other hero element uses Geist Sans.
- The role line uses a static blue-framed `Full Stack Developer` label with four corner markers, followed by an ampersand and one of the database-configured roles. Roles change every two seconds with a 300ms opacity, 4px blur and 5px vertical transition.
- Role rotation pauses when the hero is outside the viewport or the tab is hidden.
- The tagline, availability label, rotating roles and hire-link label come from MongoDB.
- The hire link uses the public email from MongoDB and sits outside the artwork's left edge on wide desktop screens.
- Social and contact actions in the hero are limited to LinkedIn, GitHub, X and Email.
- Excluded: Spotify, cat artwork, sound control, avatar switcher, light theme, verified badge and Tech Stack.

## Routes

- `/` - Home
- `/about` - Extended biography, education, current focus and working principles
- `/admin` - Protected admin area

## Bottom Dock

The dock contains exactly:

1. Home
2. Projects
3. Resume
4. Contact
5. About

Resume is a direct document action rather than a page section. Experience and GitHub Activity remain on the home page but are not dock items.

The dock is icon-only with accessible names and hover/focus tooltips, matching the primary reference's compact navigation character.

## Home Sections

1. Hero
2. Tech Stack
3. Selected Projects
4. Experience
5. GitHub Activity
6. Contact
7. Footer

The home page has no separate About or Skills section. Technology names appear only as badges on Projects and Experience.

## Excluded Public Sections

- Detailed skills matrices
- Achievements and certifications
- Sponsors
- Testimonials
- Blog
- Books and bookmarks
- Component showcase

## Motion

- Use the `motion` React library plus CSS transitions.
- Do not use GSAP in version one.
- Use one-time fade-and-rise section entrances, short local hover feedback and restrained hero choreography.
- The hero artwork remains visually stable after entry.
- Native scrolling only. No scroll hijacking, large parallax or continuous decorative motion.
- Do not implement testimonial or sponsor marquees. The Tech Stack marquee is the only allowed continuous marquee: one non-wrapping track, 50-second linear loop, hover pause and seamless duplication.
- Do not implement a custom site-wide cursor, cursor-following character, sound toggle or theme-transition animation.
- Motion remains enabled for all visitors under ADR 0002.

## Tech Stack

- A managed, visible technology strip placed directly after the hero.
- Flat rounded pills use original brand icons from `simple-icons` and database-ordered labels.
- The row never wraps at any viewport, including mobile; overflow is clipped inside the section while the 50-second marquee continues on touch devices. A responsive mask fades both edges without introducing a visible decorative gradient.

## Projects

- Home shows up to four featured published projects. `/projects` lists every published project.
- Cards use active Blob cover images, serif italic titles, categories, two-line summaries, technology icon bubbles and Live/Building status pills.
- Grid and List views are available on both pages. The preference resets to Grid on navigation.
- Cover hover uses a 1.03 scale over 500ms; arrows move 4px up-right over 200ms; live-link overlays fade in over 200ms.

## GitHub Activity

- Show only the last 12 months of GitHub contribution activity.
- Do not show recent repositories, stars, commits or repository lists.
- Fetch server-side and use a designed unavailable state if GitHub cannot be reached.
