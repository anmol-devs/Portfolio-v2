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
- Text selection uses the vivid blue highlight token; keyboard focus uses a calmer desaturated blue ring token. Orange remains reserved for small brand accents. Focusable controls render one soft 2px blue outline at 60% opacity with no second ring, border, or glow, and inputs keep that outline inset over the neutral border.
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
- The hero content column exactly matches the inner Projects width at every breakpoint. On desktop this is the shared 760px content column; the artwork keeps its 1000:442 aspect ratio, uses a 16px radius and remains fixed after its one-time entrance. Mobile uses the same artwork ratio and mirrors the desktop composition instead of a centered stack, keeping the 40px top inset.
- The hero artwork is an original procedural twilight sakura scene rendered locally from a 1600x707 scene: a plum-navy sky with a pale moon, layered ridges, still water with a broken reflection, a gnarled blossoming tree with naturally clumped blossom clusters and drifting petals. It fetches no artwork or video, uses no copied reference imagery and has no poster image request. The stored admin hero-artwork media selection remains in data for compatibility, while the live hero surface renders the sakura scene.
- The scene is presented through a subtle nearest-neighbor pixel grid of about 1.5 CSS pixels per block with `image-rendering: pixelated`, giving a gentle pixel-art finish while retaining blossom and water detail.
- The canvas paints its complete static frame immediately. Blossom sprays, petals, water glints and soft motes animate gently at 30fps only while the hero is in view and the tab is visible. Reduced-motion visitors keep the static frame.
- Artwork and identity copy rise approximately 18px into place over 500ms. No gradient is used.
- A 148px circular portrait overlaps the artwork's lower-left edge on desktop; mobile uses a 108px portrait in the same lower-left overlap. The portrait is positioned against the artwork, not the availability row.
- The availability pill sits 20px below the artwork's right edge on desktop. Its green status dot emits a one-second expanding pulse. On mobile the pill is replaced by a compact blinking green status dot at the right edge below the artwork; tapping it toggles an `Open to work` dropdown, which closes on Escape or an outside press.
- Identity copy aligns to the artwork's left edge. The name uses Instrument Serif italic; every other hero element uses Geist Sans.
- The role line places `Full Stack Developer` inside a neutral 1px rounded frame with the MIT Border Beam effect: a white conic-gradient comet clipped to the border ring, completing one linear lap every five seconds. The ampersand and database-configured rotating role follow. Roles change every two seconds with a 300ms opacity, 4px blur and 5px vertical transition.
- The identity rhythm follows the reference: 20px portrait-to-name gap, 8px name-to-role gap, 8px role-to-tagline gap and 12px tagline-to-socials gap. The role uses 20px desktop and 14px mobile type; the tagline uses 16px desktop and 14px mobile type.
- Role rotation pauses when the hero is outside the viewport or the tab is hidden.
- The tagline, availability label, rotating roles and hire-link label come from MongoDB.
- The hire link uses the public email from MongoDB and sits outside the artwork's left edge on wide desktop screens.
- Social and contact actions in the hero are limited to LinkedIn, GitHub, X and Email.
- Excluded: Spotify, cat artwork, sound control, avatar switcher, light theme and verified badge.

## Routes

- `/` - Home
- Homepage About section - Concise two-paragraph introduction shown directly below the hero
- `/admin` - Protected admin area

## Bottom Dock

The dock contains exactly:

1. Home
2. Projects
3. Resume
4. Contact

The standalone About route has been removed; About content lives only in the homepage section and is not a dock item or footer link. Resume opens a dedicated viewer page with the current PDF inline and explicit open/download actions. Experience and GitHub Activity remain on the home page but are not dock items.

- A single floating capsule holds the four links and the disabled theme control. It uses the reference track tint, padding and pill geometry with no extra rim, shadow or backdrop blur; no enclosing bar is used.
- The dock uses the Liquid Glass UI `GlassLens` segmented-control markup and optics, adapted to four real anchor links through `data-glass-option`. The selected link owns the neutral-700 resting highlight, hides it while the lens travels, and gives its label the reference travelling colour; the lens paints and visibly bends and magnifies the labels it passes.
- Public pages use the Animate UI Scroll Fade behavior without shrinking: a fixed band from the viewport bottom up to the dock's top edge masks content into the canvas and progressively blurs it up to 4px strictly inside that band. The fade follows scroll directly, clears completely at the page bottom, never blurs or scales content above the dock, and keeps the dock crisp.
- The lens engine mounts after idle and omits only the off-dock page-reflection pass so route changes stay responsive; the label painting, glass optics and resting/travelling states are unchanged. Hover and focus prefetch every route. Quick clicks, press-and-hold and horizontal drag-release all select links; there is no hover preview.
- Reduced motion or missing WebGL2 replaces the travelling lens with an instant highlight jump. No decorative lines are rendered.
- The theme control remains explicitly disabled until theme behavior is implemented.
- Mobile keeps the same reference capsule and horizontal width below 520 px, with each tab icon stacked above its label and a taller vertical footprint; the theme control remains in the capsule and the dock fits without horizontal overflow down to 320 px.

## Home Sections

1. Hero
2. About
3. Selected Projects
4. Experience
5. GitHub Activity
6. Music & Live Watch
7. Feedback (`Kind words`)
8. Footer Meta Bar + Halftone Wordmark

The home page has no separate Skills section. Technology names appear only as badges on Projects and Experience.

- Every public section heading uses semibold Geist at 15px on mobile and 18px from 640px up, half the previous display scale. Leading section icons are omitted.

## Closing Section

- The former Let's Work CTA has been removed from the homepage. Its component file remains available, but it is no longer rendered.
- GitHub Activity now closes with deliberate bottom breathing room before the footer until the replacement closing composition is approved.
- The dock's Contact item continues to open the dedicated `/contact` page; the homepage no longer owns a `#contact` section.

## Contact Page

- A dark split masthead sits above the contact tabs with 104px of clear top breathing room and no enclosing card. The left side carries the name in Instrument Serif italic and the role in Geist. The right side is a 2×2 factual grid for status, location, response time and live Jaipur time.
- The name is the page `h1`. Labels remain sentence case; only MongoDB facts and the Asia/Kolkata clock are shown. No portrait, social links, email address or marketing sentence is duplicated from the tab panels.
- A thin vertical rule appears only on desktop; mobile stacks the identity over a top-ruled facts grid. The masthead closes with a drawn hairline before the tab component.
- The tab shell stays on the page `canvas` so the background above and around the component remains continuous. The connected active-tab and panel surface uses a soft mix of `surface-raised` and `canvas` so it separates gently from the page without a hard edge; the inner form and calendar surfaces keep their existing lighter overlay color.
- Entrance motion is restrained: staggered name/role and fact reveals, a vertical rule draw and a bottom rule draw. The status dot keeps the site pulse. The local clock updates once per second with tabular numerals and no network or database request; it adds no per-second movement. No scroll-driven motion or continuous decoration is added.

## Excluded Public Sections

- Detailed skills matrices
- Achievements and certifications
- Sponsors
- Blog
- Books and bookmarks
- Component showcase

## Motion

- Use the `motion` React library plus CSS transitions.
- Do not use GSAP in version one.
- Use one-time fade-and-rise section entrances, short local hover feedback and restrained hero choreography.
- The hero artwork remains visually stable after entry.
- Native scrolling only. No scroll hijacking, large parallax or continuous decorative motion.
- Do not implement feedback, sponsor or technology marquees.
- Do not implement a custom site-wide cursor, cursor-following character, sound toggle or theme-transition animation.
- Motion remains enabled for all visitors under ADR 0002.

## About

- The About section sits directly below the hero as two short paragraphs at 1.06rem/1.66, constrained to a readable measure. The heading-to-copy and paragraph gaps stay compact.
- The opening sentence of each paragraph is emphasized through its first full stop, with additional key phrases emphasized later in the paragraph. Emphasis uses the bright ink; supporting prose uses a brighter muted tone so the contrast stays clear without going dull. One or two key phrases carry a thin dashed underline.
- The copy focuses on curiosity, new problems and the process of building; it intentionally omits academic background, current studies and prior experience.

## Projects

- The homepage Projects section defaults to a closed disclosure with the heading, a title-adjacent chevron control matching the Experience section and the `Selected work` smoked-glass folder centered in the content column. Opening the disclosure smoothly shifts the folder to its existing right-hand position on desktop while the two project paragraphs morph into the left column; closing returns the folder to center and collapses the section height. Mobile preserves the first-paragraph, folder, second-paragraph order and keeps the folder horizontally centered. Project copy follows the same first-sentence and supporting-phrase emphasis as About. The folder contains up to three featured published projects, is capped at 216px (20% larger than its previous 180px size), and uses the supplied GlassFolder source with the original dark `cobalt`-blue animated generated artwork: a real back panel, real project sheets and a frosted front panel hinged at the bottom. The folder label keeps `Selected work` and hides the project-count meta line. The open sheet fan is not clipped by the folder container.
- The homepage no longer renders a `Show all projects` button; project access stays inside the folder and through the dock.
- On fine pointers, the folder leans up to 4 degrees with the pointer and the file sheets lift from the pocket on hover. Clicking opens the front panel and fans the project sheets inside the folder; hovering an open sheet lifts it another 18px. Escape or an outside press closes the folder and restores trigger focus. The folder stays visible throughout.
- Homepage project sheets show only project cover, project name and category. The homepage Grid/List switch and `Show all projects` button are removed. Mobile uses the same scaled folder object rather than a separate carousel.
- `/projects` suppresses the public header and uses a compact vertical project index with the homepage heading treatment, Geist project names and lighter dividers. Each native link shows the project title, category and Live/Building status; hovering or keyboard-focusing a row reveals one shared spring-following cover that crossfades between projects and morphs into the unchanged detail-page hero. Touch devices keep the same index without hover imagery.
- Folder and file motion use transform and opacity only. The folder/Files state transitions over 720-900ms with the existing motion-enabled policy; no scroll hijacking or continuous loop is used.
- Project pages use React ViewTransition with matching `project-${slug}` names on the folder sheet and detail product card. Folder sheets use prefetched Next.js links so navigation starts the shared transition rather than a native page load. The morph runs for 650ms with a gentle blur bridge and falls back to normal navigation when unsupported. An optional third gallery image or poster renders centered below the standard two-image 4:3 row in a square frame with its own caption.
- Project detail typography is Geist only. The site header is suppressed on these routes. The Xenon-style sequence is: Projects back link with reduced top spacing; title plus a 3-4 word tagline and live-project domain; a right-hand 8:5 image-only product card with no divider or text band; two full-breakout 4:3 interface images with 5-6 word captions; three or four full-width paragraphs with the lead sentence in ink and supporting copy muted; a plain technology line; and one Next-project row at the bottom. No text is overlaid on the images, and GitHub links are not rendered in this iteration.

## Experience

- A vertical timeline with a continuous rule, muted dots and the shared Geist section heading.
- Each entry shows role, company, date range and a short overview by default.
- The chevron expands branded technology icons followed by the complete “What I did” contribution list.
- Expansion animates over 300ms with opacity and a grid-row transition; the chevron rotates 180 degrees over 200ms and becomes visible on desktop hover/focus.

## GitHub Activity

- The section heading is paired with a `View Profile` link; no leading GitHub mark is rendered.
- It identifies the database-derived GitHub username as the owner of the activity, with no fabricated editor-status copy.
- The contribution map uses the MIT-licensed Contribution Skyline component with a blue-only palette.
- The GitHub chart card uses the raised surface token, while the inner chart viewport paints `#121210` so the visualization area stays lighter than pure black and never relies on transparent canvas compositing.
- The flat heat map and 3D skyline share one canvas; users can switch views, hover or tap days, filter legend levels, drag to orbit in 3D and navigate with arrow keys.
- The chart starts flat and auto-raises into 3D once on its first scroll into view. After that, scrolling never changes the view; the 2D/3D toggle is the only control, and a manual choice is preserved.
- The component collapses stats below the chart on narrow screens and never causes page-level horizontal overflow.

## Music & Live Watch

- Sits after GitHub Activity and before the footer with the approved heading `Good work needs rhythm.` and supporting line `Music keeps me in flow. Time reminds me of the goal.`
- The supporting line follows the About/Projects emphasis treatment: the first sentence is bright, and the final key word carries a thin dashed underline. The GitHub-to-Music gap is tightened by reducing both the GitHub bottom padding and the Music top padding.
- Desktop places a roughly 432px music player left and a square live watch face right; mobile keeps the player first and the watch below, with no horizontal overflow. Below 640px only, the player is scaled proportionally to 90% (`~309.6px` at 390px and `~259.2px` at 320px) so cover, text, controls, progress, queue and lyrics shrink together; tablet and desktop geometry stays unchanged. The mobile cover-to-text gap uses an 18px separation without crowding the title column.
- Punjabi Songs is the default playlist and Aphrodite is the first paused track. The three-dot control is an accessible two-option language menu for Punjabi and Hindi.
- The player header uses the reference's seven-pill canvas bars in the green success token, with the reference's exact width, gap, height, alpha and smoothing rules. The bars are driven by the live Web Audio analyser for the current track, use a centred motion fallback if the browser blocks or omits analyser data, rest as flat pills when paused, suspend while off-screen or hidden, and render at up to 3× device pixel ratio. The 50%-opacity Playing/Paused text and the heart/language controls share the same 44px centreline, and the progress rail matches the header's left and right edges.
- Durations and elapsed/remaining times use Geist. The filled heart is red with a short spring pulse, no rotation, no persistent glow and no circular background. Active shuffle and repeat icons turn green without adding a circular background.
- The player keeps artwork, title, artist, progress, shuffle, previous, play/pause, next, tri-state repeat and an expandable queue that shows three upcoming songs at a time with chevron paging and a single page number. Reaching the end of a track automatically starts the next one, wrapping from the final track back to the first. Tracks without lyrics use the full title row and permit wrapping instead of truncation.
- Playback uses one metadata-only audio element and loads a source only after playback is requested. The imported catalogue now supplies optimized cover art and audio for every published track; any later missing attachment still leaves transport controls, progress and queue selection cleanly disabled.
- The lyrics affordance is a compact chrome `Lyrics` pill in the title-right slot. Pressing it removes the trigger with a short blur/scale morph; a two-line timed preview takes its place. The current lyric stays crisp while the next line is deliberately softer and blurred.
- Lyrics load only after the trigger is pressed and remain cached for the session. Clicking the lyric text hides the preview and restores the metallic trigger through the same height/fade transition. Desktop overlays the preview in the reserved title-right column, centers the lyric block against the title-and-artist block, keeps the artwork and text positions fixed, and never changes the player dimensions. Mobile eases the title to the artwork top, animates the preview from zero to its content height below the artist, and leaves a compact gap before the progress rail. The loading skeleton matches the loaded two-line height so the card expands once without rebounding. Lines wrap without clipping or overlapping; tracks without timed LRC data omit the trigger.
- The artwork glow stays restrained: a small blue bloom at low opacity, with no large halo around the active cover.
- The captionless watch face uses one thin outer boundary, a rounded-square tick ring, inward large cardinal numerals, Asia/Kolkata with a continuously sweeping cobalt second hand, updates its accessible label once per second, suspends while the tab is hidden and does not make any network request.

## Feedback

- Sits after Music & Live Watch and before the footer in a dedicated `#feedback` section using the standard 50rem `PublicContainer` and Geist section heading `Kind words`. Section spacing is `pt-10 pb-8 sm:pt-12 sm:pb-10`, with content starting at `mt-6 sm:mt-8` and no separate background band or gradient.
- Feedback entries are managed from `/admin/feedback`; only visible entries are queried, sorted by explicit order then creation order. Optional author avatars resolve only from active image media and fall back to initials.
- When no visible feedback exists, the section renders the approved 21st.dev-inspired empty state alongside four feedback prompts. From `md` upward, the prompts sit in the left column as a plain numbered list in Geist only (no heading, supporting copy, dividers or decorative lines) covering standout experience, thoughtful work, smoother process and advice for a future collaborator, while the `Wall of Love 💖` heading, fixed 320x208 folder stage, `Oops..There is no feedback`, `Be the first one to add feedback` and dashed-pill `Add Feedback` button sit in the right column. Mobile puts the numbered questions first, with the folder block stacked beneath them. The button is an intentional no-op until a submission flow is approved.
- The folder is an accessible native button (`aria-expanded`, Enter/Space). Clicking toggles the three papers and front panel with the reference spring values (`-38/-70`, `0/2`, `42/75` horizontal paths; `2/-75`, `0/-95`, `1/-80` vertical paths; rotations `-3/-8`, `0/1`, `3.5/9`, front panel `rotateX 0/-35` with bottom origin). Reduced-motion visitors get an instant state change without the heart loop.
- Hovering the `Love 💖` pill pulses the heart with scale `[1, 1.1, 1]` over `0.7s` `easeInOut`; the loop is disabled under reduced motion. Surfaces use solid site paper/neutral tokens, never decorative gradients.
- When visible feedback exists, entries render in a one-column mobile / two-column `sm+` grid of dark `surface` cards with `line` borders. Quotes use the shared `RichText` emphasis and dashed-underline treatments; the footer shows optional active avatar or initials, Geist semibold author name and optional `role · company`. Cards use a single staggered fade/rise reveal once in view, disabled for reduced motion, with no continuous decorative animation.

## Footer

- The footer is shared by every public page and uses the same 50rem maximum width and horizontal padding as the homepage content column.
- A centered availability line reads `Open to work, internship or freelance.`, with `Open to work,` in full ink and the availability muted.
- Above it, the larger `Anmol` signature is rendered frameless on a `2.35:1` stage from static Hamburg Signature vector outlines in `#E4E8F2`, so the finished name keeps the typeface's exact connected letterforms and stays perfectly smooth at browser zoom. Ordered stroke-layer centerline paths (`A-up`, `A-down`, `A-arch`, `A-bar`, `n`, `m`, `o-entry`, `o-loop`, `l-up`, `l-down`), each paired with a dedicated SVG `<clipPath>` corridor inside the reveal `<mask>`, trace the name in continuous natural handwriting order without showing a pen or cursor; isolating each crossing stroke prevents earlier passes—such as the `A` diagonals/arch, `o` entry/exit, and the `l` ascender—from leaking into future crossing strokes or the descending stem of `l` before their turn. Bézier controls are bounded to each segment so the path cannot overshoot its endpoints, and the round pen is supplemented by four exact contour-derived brush caps along the tapered A and m tips; each cap inks only after the pen reaches it, so there is no premature future ink, completion handoff, or late shape extension. The paths, stroke clip corridors, brush caps, per-letter outlines, placement, text, and timing live in `src/config/hamburg-signature.json`, `src/config/hamburg-ink-paths.json`, `src/config/hamburg-brush-caps.json`, and `src/config/hamburg-outline-glyphs.json`; changing the signature only requires replacing those configuration sources, not the animation component.
- Autoplay begins when the footer enters view after the `520ms` intro fade/translate. The writing sequence takes about `3.2s` (`A` followed by one continuous cursive sweep across `nmol`); after completion the signature waits `2.3s`, fades with a `320ms` blur, and rewrites while visible. Reduced-motion visitors receive the finished signature with no loop. Hamburg Signature is bundled under `src/app/fonts` with its personal-use license note beside the source asset.
- The database-backed email, `Book a 15-minute call` and `Made with passion and love` sit on one centred horizontal row with generous spacing on desktop. Narrow screens stack them responsively because the three full labels cannot fit legibly at phone width. The booking link opens the default booking tab on `/contact`.
- The footer retains safe-area and fixed-dock bottom clearance at every viewport.
- The previous copyright bar, social links, halftone canvas wordmark and its dedicated font are removed.

## GitHub Activity

- Show only the last 12 months of GitHub contribution activity.
- Do not show recent repositories, stars, commits or repository lists.
- Fetch server-side and use a designed unavailable state if GitHub cannot be reached.
