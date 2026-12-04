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
- Text selection and focus highlights use a blue focus token; orange remains reserved for small brand accents. Inputs use one soft 2px blue focus outline at 60% opacity, inset over the neutral border, with no separate colored border or glow.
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
- The hero content column exactly matches the inner Tech Stack and Projects width at every breakpoint. On desktop this is the shared 760px content column; the artwork keeps its 1000:442 aspect ratio, uses a 16px radius and remains fixed after its one-time entrance. Mobile uses a wider 2.04:1 artwork ratio and a 40px top inset to mirror the primary reference.
- Artwork and identity copy rise approximately 18px into place over 500ms. No gradient is used.
- A 140px circular portrait overlaps the artwork's lower-left edge on desktop; mobile centers a 128px portrait. The portrait is positioned against the artwork, not the availability row.
- The availability pill sits 20px below the artwork's right edge on desktop and 96px below the artwork on mobile, centered. Its green status dot emits a one-second expanding pulse.
- Identity copy aligns to the artwork's left edge. The name uses Instrument Serif italic; every other hero element uses Geist Sans.
- The role line places `Full Stack Developer` inside a neutral 1px rounded frame with the MIT Border Beam effect: a white conic-gradient comet clipped to the border ring, completing one linear lap every five seconds. The ampersand and database-configured rotating role follow. Roles change every two seconds with a 300ms opacity, 4px blur and 5px vertical transition.
- The identity rhythm follows the reference: 20px portrait-to-name gap, 8px name-to-role gap, 8px role-to-tagline gap and 12px tagline-to-socials gap. The role uses 20px desktop and 14px mobile type; the tagline uses 16px desktop and 14px mobile type.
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

- Clear liquid-glass capsule built from a neutral translucent tint, static backdrop blur with saturation and slight darkening, dual inset rim highlights, a soft neutral shadow and the WebGL liquid overlay. The blur is static rather than animated, and the previous SVG displacement path remains excluded, avoiding the Chromium compositor color artifacts while keeping the surface sharp and legible. Browsers without backdrop filtering receive a more opaque neutral fallback, and `prefers-reduced-transparency: reduce` disables blur and raises the tint opacity.
- Labels and icons show in a row on desktop. Below 520px the dock stacks a 20px icon over a 10px label, widens to fill nearly the viewport, and keeps the previous compact lens dimensions.
- The active item is rendered by a transparent WebGL layer: two spring-driven liquid blobs merge into a capsule, split into three transient droplets on longer jumps, squash on impact, and settle with the reference's specular, fresnel and faint cool-white refracted rim. The liquid body uses very low neutral alpha so the blurred page remains visible through it. The selected label and icon update in the same frame as the liquid.
- The selection rests as a flat inset. A tab tap forms the lens for the duration of the travel and then subsides; a hold forms a larger lens just inside the bar, and a drag moves it 1:1 with the pointer. The lens carries a thin neutral contour; the rim stays neutral over empty space.
- The dock content sits beneath the lens. A real backdrop-refraction layer applies a Snell's-law displacement map through an SVG `backdrop-filter`, with separate red, green and blue displacement scales. The labels and icons are what get split, so the prismatic fringe appears only where the lens boundary crosses them, as in WhatsApp. The bar hairline is softly blurred and stays neutral while the lens is active.
- The lens body stays unfrosted and sharp. The bend is confined to a narrow rim band, so the centre of the lens keeps the label/icon edges crisp while the crossings at the boundary carry the strong spectral separation.
- On compact screens the moving lens stretches modestly (about 1.3× a tab) and flattens; desktop keeps its existing one-tab width. The stretched body remains unfrosted and uses the same content-edge refraction.
- The default nav carries a subtle neutral gray tint. Dragging raises the tint to a stronger gray so the lens reads clearly; tap travel and holds keep the default gray.
- The dock renders no decorative hover lines above or below the bar. Pressing anywhere adds a liquid ripple; selecting an item adds its icon-specific feedback and, for the drop effect, an additional sampled ripple.
- Home uses the hop/door-fill feedback, Projects spins, Resume drops with splash droplets and Contact uses an in-place pop. Every icon remains within its dock slot. The active icon remains lifted and scaled.
- The trailing control previews the light/dark switch in its dark state and is explicitly disabled until theme behavior is implemented.
- The shader reuses its uniform buffers and removes expired droplets/ripples in place so the animation loop does not allocate every frame. It stops while idle or off-screen and resumes on interaction. If WebGL is unavailable, the reference's stretched glass-drop fallback is used. Motion remains enabled for every visitor; no reduced-motion override is added.

## Home Sections

1. Hero
2. Tech Stack
3. Selected Projects
4. Experience
5. GitHub Activity
6. Let's Work CTA
7. Footer Meta Bar + Halftone Wordmark

The home page has no separate About or Skills section. Technology names appear only as badges on Projects and Experience.

- Every public section heading follows the primary reference's display scale: Instrument Serif at 30px/36px on mobile and 36px/40px on desktop. Section icons scale from 20px to 24px so the heading remains the unmistakable visual anchor.

## Let's Work CTA

- A prominent closing CTA sits directly above the footer, using the homepage availability, two-line availability note, response-time note and editable contact CTA from MongoDB. Its height is capped at 72dvh / 42rem so the closing sequence keeps its presence without full-screen dead space. The resting state does not repeat the email address; it appears only inside the activated email action.
- The heading lifts on hover while the circular arrow fills and the side rules extend. Activating the block fades the resting state into a staggered email action rather than opening a modal.
- The section owns the homepage `#contact` hash, while the dock's Contact item opens the dedicated `/contact` page. Extra bottom spacing creates a deliberate gap before the halftone wordmark.

## Contact Page

- A dark split masthead sits above the contact tabs with 104px of clear top breathing room and no enclosing card. The left side carries the name in Instrument Serif italic and the role in Geist. The right side is a 2×2 factual grid for status, location, response time and live Jaipur time.
- The name is the page `h1`. Labels remain sentence case; only MongoDB facts and the Asia/Kolkata clock are shown. No portrait, social links, email address or marketing sentence is duplicated from the tab panels.
- A thin vertical rule appears only on desktop; mobile stacks the identity over a top-ruled facts grid. The masthead closes with a drawn hairline before the tab component.
- The tab shell is canvas-colored and visually seamless with the page. Only the tab panel uses the homepage card `surface`; inner forms use one subtle additional surface. The lighter `surface-raised` hull is not used on the contact page.
- Entrance motion is restrained: staggered name/role and fact reveals, a vertical rule draw and a bottom rule draw. The status dot keeps the site pulse. The local clock updates once per second with tabular numerals and no network or database request; it adds no per-second movement. No scroll-driven motion or continuous decoration is added.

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

## Halftone Wordmark Footer

- A slim footer meta bar sits below the closing CTA: copyright and rights copy on the left and the existing social links on the right. On mobile the copyright sits left, rights copy sits right without a separator, and social icons center on the next row. It uses a single top rule, compact vertical padding and aligns closely to the wordmark's outer width.
- A canvas wordmark follows the meta bar. Mobile keeps the full-bleed treatment; from the desktop breakpoint it is centered within a 62rem cap so the visible artwork aligns with the 50rem homepage column. The artwork occupies 80% of that canvas, and the container height eases from 13rem on mobile to 20vw with an 18rem desktop cap, preserving dock clearance without excess scale.
- The wordmark reads `anmol`, uses Inter Tight 800 and is rendered as a six-pixel halftone grid with 20% bottom crop.
- Dots rest in a warm off-white `#f2f0ea`; pointer displacement warms only the moving dots from warm white to blue `#4f8cff` over a 28px falloff. The canvas repaints with the site's `--canvas` background so the footer blends seamlessly with the page.
- Dots use the reference spring model around an 80px pointer radius, with a 900ms radial shock wave on click and restrained print grain.
- No studio label, link columns, back-to-top button or other footer UI is included. A 96px internal bottom inset keeps the artwork clear of the fixed dock.

## GitHub Activity

- Show only the last 12 months of GitHub contribution activity.
- Do not show recent repositories, stars, commits or repository lists.
- Fetch server-side and use a designed unavailable state if GitHub cannot be reached.
