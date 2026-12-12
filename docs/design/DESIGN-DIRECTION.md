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
6. Music & Live Watch
7. Footer Meta Bar + Halftone Wordmark

The home page has no separate About or Skills section. Technology names appear only as badges on Projects and Experience.

- Every public section heading follows the primary reference's display scale: Instrument Serif at 30px/36px on mobile and 36px/40px on desktop. Section icons scale from 20px to 24px so the heading remains the unmistakable visual anchor.

## Closing Section

- The former Let's Work CTA has been removed from the homepage. Its component file remains available, but it is no longer rendered.
- GitHub Activity now closes with deliberate bottom breathing room before the footer until the replacement closing composition is approved.
- The dock's Contact item continues to open the dedicated `/contact` page; the homepage no longer owns a `#contact` section.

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

- Home renders one `Selected work` smoked-glass folder containing up to three featured published projects. It uses the supplied GlassFolder source and dark `cobalt`-blue generated artwork: a real back panel, real project sheets and a frosted front panel hinged at the bottom.
- On fine pointers, the folder leans up to 4 degrees with the pointer and the file sheets lift from the pocket on hover. Clicking opens the front panel and fans the project sheets inside the folder; hovering an open sheet lifts it another 18px. Escape or an outside press closes the folder and restores trigger focus. The folder stays visible throughout.
- Homepage project sheets show only project cover, project name and category. The homepage Grid/List switch is removed; `Show all projects` remains below the folder. Mobile uses the same scaled folder object rather than a separate carousel.
- `/projects` keeps the complete published-project browser with Grid/List views, cover images, summaries, technology bubbles and Live/Building status pills. Every card on both pages opens its project case study.
- Folder and file motion use transform and opacity only. The folder/Files state transitions over 720-900ms with the existing motion-enabled policy; no scroll hijacking or continuous loop is used.
- Project pages use React ViewTransition with matching `project-${slug}` names on the folder sheet and detail product card. Folder sheets use prefetched Next.js links so navigation starts the shared transition rather than a native page load. The morph runs for 650ms with a gentle blur bridge and falls back to normal navigation when unsupported.
- Project detail typography is Geist only. The site header is suppressed on these routes. The Xenon-style sequence is: Projects back link with reduced top spacing; title plus a 3-4 word tagline and live-project domain; a right-hand 8:5 image-only product card with no divider or text band; two full-breakout 4:3 interface images with 5-6 word captions; three or four full-width paragraphs with the lead sentence in ink and supporting copy muted; a plain technology line; and one Next-project row at the bottom. No text is overlaid on the images, and GitHub links are not rendered in this iteration.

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

## Music & Live Watch

- Sits after GitHub Activity and before the footer with the approved heading `Good work needs rhythm.` and supporting line `Music keeps me in flow. Time reminds me of the goal.`
- Desktop places a roughly 432px music player left and a square live watch face right; mobile stacks a roughly 344px player first and the watch below with no horizontal overflow. The mobile cover-to-text gap uses an 18px separation without crowding the title column.
- Punjabi Songs is the default playlist and Aphrodite is the first paused track. The three-dot control is an accessible two-option language menu for Punjabi and Hindi.
- The player header uses the reference's seven-pill canvas bars in the green success token, with the reference's exact width, gap, height, alpha and smoothing rules. The bars are driven by the live Web Audio analyser for the current track, use a centred motion fallback if the browser blocks or omits analyser data, rest as flat pills when paused, suspend while off-screen or hidden, and render at up to 3× device pixel ratio. The 50%-opacity Playing/Paused text and the heart/language controls share the same 44px centreline, and the progress rail matches the header's left and right edges.
- Durations and elapsed/remaining times use Geist. The filled heart is red with a short spring pulse, no rotation, no persistent glow and no circular background. Active shuffle and repeat icons turn green without adding a circular background.
- The player keeps artwork, title, artist, progress, shuffle, previous, play/pause, next, tri-state repeat and an expandable queue that shows three upcoming songs at a time with chevron paging and a single page number. Reaching the end of a track automatically starts the next one, wrapping from the final track back to the first. Tracks without lyrics use the full title row and permit wrapping instead of truncation.
- Playback uses one metadata-only audio element and loads a source only after playback is requested. The imported catalogue now supplies optimized cover art and audio for every published track; any later missing attachment still leaves transport controls, progress and queue selection cleanly disabled.
- The lyrics affordance is a compact chrome `Lyrics` pill in the title-right slot. Pressing it removes the trigger with a short blur/scale morph; a two-line timed preview takes its place. The current lyric stays crisp while the next line is deliberately softer and blurred.
- Lyrics load only after the trigger is pressed and remain cached for the session. Clicking the lyric text hides the preview and restores the metallic trigger through the same height/fade transition. Desktop overlays the preview in the reserved title-right column, centers the lyric block against the title-and-artist block, keeps the artwork and text positions fixed, and never changes the player dimensions. Mobile eases the title to the artwork top, animates the preview from zero to its content height below the artist, and leaves a compact gap before the progress rail. The loading skeleton matches the loaded two-line height so the card expands once without rebounding. Lines wrap without clipping or overlapping; tracks without timed LRC data omit the trigger.
- The artwork glow stays restrained: a small blue bloom at low opacity, with no large halo around the active cover.
- The captionless watch face uses one thin outer boundary, a rounded-square tick ring, inward large cardinal numerals, Asia/Kolkata with a continuously sweeping cobalt second hand, updates its accessible label once per second, suspends while the tab is hidden and does not make any network request.

## Footer

- The footer is shared by every public page and uses the same 50rem maximum width and horizontal padding as the homepage content column.
- A centered availability line reads `Open to work, internship or freelance.`, with `Open to work,` in full ink and the availability muted.
- Above it, the larger `Anmol` signature is rendered frameless on a `2.35:1` stage from static Hamburg Signature vector outlines in `#E4E8F2`, so the finished name keeps the typeface's exact connected letterforms and stays perfectly smooth at browser zoom. Config-driven centerline writing paths reveal those outlines in natural writing order without showing a pen or cursor; the final `l` has a dedicated local dash path that retains the connected o→l entry but remains fully hidden until the l segment starts, so its ascender, upper loop, descending stroke, and flourish cannot be clipped or previewed early. Bézier controls are bounded to each segment so the path cannot overshoot its endpoints, and the round pen is supplemented by four exact contour-derived brush caps along the tapered A and m tips; each cap inks only after the pen reaches it, so there is no premature future ink, completion handoff, or late shape extension. The paths, brush caps, per-letter outlines, placement, text, and timing live in `src/config/hamburg-signature.json`, `src/config/hamburg-ink-paths.json`, `src/config/hamburg-brush-caps.json`, and `src/config/hamburg-outline-glyphs.json`; changing the signature only requires replacing those configuration sources and regenerating the geometry, not the animation component.
- Autoplay begins when the footer enters view after the `520ms` intro fade/translate. The writing sequence takes about `3.6s`; after completion the signature waits `2.3s`, fades with a `320ms` blur, and rewrites while visible. Reduced-motion visitors receive the finished signature with no loop. Hamburg Signature is bundled under `src/app/fonts` with its personal-use license note beside the source asset.
- The database-backed email, `Book a 15-minute call` and `Made with passion and love` sit on one centred horizontal row with generous spacing on desktop. Narrow screens stack them responsively because the three full labels cannot fit legibly at phone width. The booking link opens the default booking tab on `/contact`.
- The footer retains safe-area and fixed-dock bottom clearance at every viewport.
- The previous copyright bar, social links, halftone canvas wordmark and its dedicated font are removed.

## GitHub Activity

- Show only the last 12 months of GitHub contribution activity.
- Do not show recent repositories, stars, commits or repository lists.
- Fetch server-side and use a designed unavailable state if GitHub cannot be reached.
