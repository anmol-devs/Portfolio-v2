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
- Decorative gradients remain prohibited. Subtle specular gradients are allowed only inside the liquid-glass dock and the active skyline visualization.
- The site remains dark-only for now. The dock includes a visible light/dark switch placeholder; theme switching will be implemented later.

## Typography

- Display and editorial accent: Instrument Serif, including italic. The hero name is the only serif-italic element in the hero.
- Body and interface: Poppins across the rest of the site.
- Hero interface: Geist Sans for the role line, rotating roles, tagline, availability state, hire link and social row.
- Small technical metadata: Geist Mono, used sparingly.
- Self-host through Next.js font loading. Do not request fonts from Google at runtime.

## Home Hero

- The public header is hidden on `/`; the four-item liquid-glass dock remains visible.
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

About remains available from the footer but is not a dock item. Resume opens a dedicated viewer page with the current PDF inline and explicit open/download actions. Experience and GitHub Activity remain on the home page but are not dock items.

- Dark liquid-glass capsule built from a smoked translucent navy tint, dual inset rim highlights, deep blue-black shadow and the WebGL liquid overlay. Backdrop filtering is intentionally excluded to prevent Chromium compositor color artifacts while keeping the surface sharp and legible.
- Labels and icons show on desktop. Labels become visually hidden below 520px while remaining accessible.
- The active item is rendered by a transparent WebGL layer: two spring-driven liquid blobs merge into a capsule, split into three transient droplets on longer jumps, squash on impact, and settle with the reference's specular, fresnel and iridescent blue-mint rim. The selected label and icon update in the same frame as the liquid.
- The glass responds continuously to mouse position with two constrained shader meniscus highlights along the top and bottom edges. No broad cursor color field is rendered. Pressing anywhere adds a liquid ripple; selecting an item adds its icon-specific feedback and, for the drop effect, an additional sampled ripple.
- Home uses the hop/door-fill feedback, Projects spins, Resume drops with splash droplets and Contact uses an in-place pop. Every icon remains within its dock slot. The active icon remains lifted and scaled.
- The trailing control previews the light/dark switch in its dark state and is explicitly disabled until theme behavior is implemented.
- The shader reuses its uniform buffers and removes expired droplets/ripples in place so the animation loop does not allocate every frame. It stops while idle or off-screen and resumes on interaction. If WebGL is unavailable, the reference's stretched glass-drop fallback is used. Motion remains enabled for every visitor; no reduced-motion override is added.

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

## Experience

- A vertical timeline with a continuous rule, muted dots and the shared serif section heading.
- Each entry shows role, company, date range and a short overview by default.
- The chevron expands branded technology icons followed by the complete “What I did” contribution list.
- Expansion animates over 300ms with opacity and a grid-row transition; the chevron rotates 180 degrees over 200ms and becomes visible on desktop hover/focus.

## GitHub Activity

- The section heading is paired with a GitHub mark and a `View Profile` link.
- It identifies the database-derived GitHub username as the owner of the activity, with no fabricated editor-status copy.
- The contribution map uses the MIT-licensed Contribution Skyline component with a blue-only palette.
- The flat heat map and 3D skyline share one canvas; users can switch views, hover or tap days, filter legend levels, drag to orbit in 3D and navigate with arrow keys.
- The component collapses stats below the chart on narrow screens and never causes page-level horizontal overflow.

## GitHub Activity

- Show only the last 12 months of GitHub contribution activity.
- Do not show recent repositories, stars, commits or repository lists.
- Fetch server-side and use a designed unavailable state if GitHub cannot be reached.
