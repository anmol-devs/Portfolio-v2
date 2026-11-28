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

- Display and editorial accent: Instrument Serif, including italic.
- Body and interface: Poppins.
- Small technical metadata: Geist Mono, used sparingly.
- Self-host through Next.js font loading. Do not request fonts from Google at runtime.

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
2. Selected Projects
3. Experience
4. GitHub Activity
5. Contact
6. Footer

The home page has no separate About or Skills section. Technology names appear only as badges on Projects and Experience.

## Excluded Public Sections

- Skills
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
- Do not implement testimonial, sponsor or technology marquees.
- Do not implement a custom site-wide cursor, cursor-following character, sound toggle or theme-transition animation.
- Motion remains enabled for all visitors under ADR 0002.

## GitHub Activity

- Show only the last 12 months of GitHub contribution activity.
- Do not show recent repositories, stars, commits or repository lists.
- Fetch server-side and use a designed unavailable state if GitHub cannot be reached.
