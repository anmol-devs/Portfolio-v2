# Project Image System

Status: approved with the Crodonian image refresh on 2026-12-08.

## Asset Roles

Each project uses three required images:

1. `main artwork` — the project-detail hero and project-card image.
2. `supporting image 1` — App Store-style presentation of the strongest product capability.
3. `supporting image 2` — App Store-style presentation of the next strongest product capability.

A project may include one optional third gallery image when a supplied real-world asset (such as a printed poster) should appear on the project page. The detail page keeps the first two images in the standard two-column 4:3 row and renders the optional third image centered beneath them in its native square presentation with its own caption.

The homepage glass folder is not a project image. Its original cobalt-blue generated folder artwork and motion stay unchanged.

## Main Artwork

- Use the project logo or identity mark as the source, but remove its background and do not display the finished mark.
- Build the composition from the mark's outer edges, internal cuts, and directional geometry.
- Trace each mark component once as a single closed contour; never stack offset, repeated, or overlapping outlines.
- Keep the primary mark near the Xenon reference scale: centered, restrained, and surrounded by generous negative space.
- Use technical rings, crosshairs, ticks, and hairlines as supporting structure only.
- No text, logo lockup, product name, screenshot, or decorative gradients.
- Crodonian output: `2400 × 1500` PNG, edge-only Crodonian contour artwork.

## Supporting Images

- Generate with `Nano Banana 2.1` in Google AI Studio: `gemini-nano-banana-2.1`.
- Use `4:3`, `2K`, and `Images only`.
- Upload a clean, brand-free screenshot of the real product interface as the UI reference.
- Ask for an App Store / Play Store-style product feature design, not artwork.
- Preserve the supplied product UI rather than inventing a different dashboard.
- Keep browser chrome empty: no URL, domain, brand name, or invented website name.
- Add no marketing headline, captions, badges, logos, watermarks, or decorative geometry.
- Use deep graphite, cool off-white, and the project's restrained accent colour.
- The only visible letters should be the product UI's own content.
- Final delivery size: `2400 × 1800` PNG, then WebP quality `92`.

## Generation Workflow

1. Capture or prepare clean product UI references without navigation branding where required.
2. Generate both supporting designs separately in fresh AI Studio chats.
3. Wait for a true generated 4:3 image; never accept the uploaded reference thumbnail as the result.
4. Inspect for invented URLs, fake branding, altered UI copy, and unwanted artwork.
5. Regenerate only the failed image with one targeted prompt correction.
6. Crop/resize to `2400 × 1800`, optimize to WebP, upload through the Media Library, and update only that project's references.
7. Preserve all previous media records and verify desktop/mobile rendering before committing.

## Crodonian Approved Sources

Durable archive:

- `D:\Personal\Projects\Portfolio Media\generated\crodonian-2026-12\source`
- `D:\Personal\Projects\Portfolio Media\generated\crodonian-2026-12\reference`
- `D:\Personal\Projects\Portfolio Media\generated\crodonian-2026-12\prompts`

The archive contains the approved source artwork, product-design finals, clean and raw UI references, the original Crodonian logo, exact prompts, generation script, layout preview, and AI Studio provenance screenshots.

## OutPresence Approved Sources

- Archive: `D:\Personal\Projects\Portfolio Media\generated\outpresence-2026-12` with `source`, `reference`, and `prompts` folders.
- Main artwork uses one clean contour per OutPresence ribbon and spark component on a high-contrast warm ivory field with stronger cobalt-blue, cyan, and amber-gold accents; the previous light-theme, dark-studio single-contour, and triple-contour masters are preserved only as history.
- The final supporting gallery uses two user-generated Nano Banana 3 designs at 4:3, 2K, Images only: the Review Request Poster design and the customer-stories design, recomposited on clean light warm-stone studio backgrounds with neutral shadows and no blue glow or haze. The previous dark-glow compositions, review-helper, and print-studio designs remain archive history only.
- The user-supplied `Review Request Poster.png` is preserved unchanged as the poster reference and is no longer displayed as a third gallery slot.
- Final gallery references and prompts are archived as `reference/review-request-poster.png`, `reference/outpresence-customer-stories.png`, `prompts/outpresence-poster-prompt.txt`, and `prompts/outpresence-customer-stories-prompt.txt`; the delivered masters are `source/outpresence-poster-design.png` and `source/outpresence-customer-stories-design.png`, with prior dark-glow versions retained as `source/outpresence-poster-design-dark-glow.png` and `source/outpresence-customer-stories-design-dark-glow.png`.

## StayWise.ai Approved Sources

- Archive: `D:\Personal\Projects\Portfolio Media\generated\staywise-2026-12` with `source`, `reference`, and `prompts` folders.
- User-approved main artwork exception: the hero cover renders the user-supplied hotel-and-palm icon as a crisp white outline directly on a lighter mid-blue technical field with subtle ring geometry only—no surrounding tile, filled block, or rounded-square blue frame—so the icon outline leads and color never overpowers it. The original transparent icon is preserved as `reference/staywise-hotel-icon-original.png`; the previous dark no-frame, outline-framed, filled-tile, sparkle-icon, and homepage screenshot covers are preserved only as history.
- The two supporting gallery images are planned as text-free Nano Banana 3 artworks: one explains the complete hotel discovery, AI matching, booking/payment and owner-tool product at a glance, and one explains AI hotel recommendations from traveler preferences. Both must contain zero text, numbers, labels, watermarks, invented UI or clutter.
- The final supporting gallery uses two user-approved, text-free photorealistic editorial photographs generated from scratch with Nano Banana 3: `source/staywise-app-overview-design.png` (the concierge-desk phone showing a confirmed stay, verified stars, secure payment and digital room access) and `source/staywise-ai-recommendations-design.png` (the terrace phone showing preference icons and three AI-curated hotel options). Raw generated JPGs and 2400 × 1800 PNG/WebP delivery masters are archived. Retired layout guides, 3D-scene prompts, room-only prompts and prior hotel-list-screen prompt remain history only under `reference/archive/layout-guides-v2`, `prompts/archive/scene-prompts-v3`, `prompts/archive/room-prompts-v4`, and `prompts/archive/concierge-hotels-prompt-v5`.

## JECRCGo Sources

- JECRCGo is published with launch status Building, no live or GitHub links, a complete hero cover and two approved gallery images.
- The hero cover is a 2400 × 1500 vector-derived outline artwork: the exact bus mark extracted from the user-supplied artwork sits inside a crimson campus route loop with stop nodes, a navy destination pin, and a faint light-gray campus map grid. Masters are archived as `source/jecrcgo-main-artwork.svg`, `.png` and `.webp`.
- Gallery masters are archived under `D:\Personal\Projects\Portfolio Media\generated\jecrcgo-2026-12\source`: `jecrcgo-driver-operations-design.png` (caption "Driver duty, live telemetry and issue reporting") and `jecrcgo-student-experience-design.png` (caption "Student routes, live map and digital bus pass"), each with its raw JPG and 2400 × 1800 WebP delivery copy.
- Existing JECRCGo guidebook screenshots and bus illustrations remain reference material under `D:\Personal\Projects\JecrcGo\manuals\assets` and `frontend\public\illustrations`.

## Intervor Approved Sources

- Archive: `D:\Personal\Projects\Portfolio Media\generated\intervor-2026-12` with `source`, `reference`, `scripts`, and `prompts` folders.
- The approved main artwork is a flat, gradient-free 2400 × 1500 technical artwork: the exact Intervor mark (wordmark removed) is traced into seven single closed vector contours at 940 px width and centred on a technical dial disc with two concentric rings, 72 bold calibration ticks, restrained violet arcs, and a 41-bar live-voice waveform. The heavier 6 px contour strokes and reduced fine-line density keep the artwork crisp at the 320 px project cover card. The palette is limited to deep ink `#0F0C17`, disc `#18122A`, mark violet `#8A3FFC`, lilac `#CDBEFF`, and off-white `#F6F1FF`; there is no text, lockup, screenshot, or decorative gradient. Masters are archived as `source/intervor-main-artwork.svg`, `.png`, and `.webp`; the previous thinner artwork is retained under `source/archive/intervor-main-artwork-thin-v1.*`.
- Supporting images are deterministic 2400 × 1800 compositions built from real screenshots of Intervor's production frontend build with representative mock session data. `source/intervor-interview-room-design.png`/`.webp` shows the split-screen Active Interview Room (AI interviewer chat, live voice controls, Python editor, and passing Output Console) in a minimal browser frame; `source/intervor-skill-radar-design.png`/`.webp` shows the real dashboard evaluation view with Average Readiness 82/100, Sessions Completed 24 and the six-dimension Skill Performance Radar, captioned "Skill radar and AI evaluation". The earlier code-editor/AI-verdict composition is retained under `source/archive/intervor-ai-evaluation-code-verdict-v1.*` only. No AI-generated UI, invented copy, badges, URLs, or watermarks are used.
- Reference captures, exact composition scripts, and the anti-AI-slop design brief are archived under `reference/`, `scripts/`, and `prompts/intervor-image-brief.md`.

## Crodonian Prompts

### Services Product Design

```text
Use case: ads-marketing / UI mockup
Asset type: 4:3 app-store-style product feature design for the Crodonian portfolio project gallery.

Primary request: Create a premium product-marketing design around the supplied Crodonian services page. Show the real interface inside a large, front-facing desktop browser window with only very subtle depth. The supplied UI is the hero and must remain crisp and readable. Center it with generous negative space. Use a deep graphite studio background, a narrow cool-blue rim light around the browser frame, a restrained floor shadow, and a soft realistic reflection. It must look like a polished Mac App Store / App Store product feature image, not an artwork.

Input image: the supplied screenshot is the product UI. Preserve its existing layout and content as faithfully as possible. Do not invent a different dashboard.

Composition: 4:3 landscape. One browser window occupying roughly 72% of the width and 70% of the height. No marketing headline, no additional captions, no badges, no added icons, no logo, no watermark, no decorative geometry, no abstract shapes, no floating UI panels, no particles, no sci-fi scenery, no clutter.

Style: premium, minimal, editorial, realistic product presentation. Palette: deep graphite #141519, cool off-white #ECEEF2, restrained blue #6CB4E8. Crisp microtexture, subtle depth, high fidelity, restrained contrast. No gradient-heavy poster styling and no illustration.
```

### Project-Intake Product Design

```text
Use case: ads-marketing / UI mockup
Asset type: 4:3 app-store-style product feature design for the Crodonian portfolio project gallery.

Primary request: Turn the supplied Crodonian project-intake and direct-review interface into a premium product marketing screenshot. Show the real interface inside a large, front-facing desktop browser window with only subtle depth, positioned slightly left of center. Use a narrow cool-blue light plane and clean negative space on the right. The intake form and the review steps must remain crisp and readable.

Input image: the supplied screenshot is the product UI. Preserve its existing layout and content as faithfully as possible. Do not invent extra interface sections or replace the form with a dashboard.

Composition: 4:3 landscape. The browser window occupies roughly 80% of the width and 72% of the height. The browser chrome must be minimal and empty: only three small traffic-light dots and a blank neutral bar. No address bar text, no URL, no domain, no brand name, no invented website name. No marketing headline, no additional captions, no badges, no added icons, no logo, no watermark, no ornamental geometry, no abstract objects, no floating cards, no particles, no sci-fi scenery.

Style: polished Mac App Store / App Store product feature image. Deep graphite #141519, cool off-white #ECEEF2, restrained blue #6CB4E8. Cool blue rim light, understated shadow and floor reflection, realistic, minimal, sharp, premium, restrained contrast. No gradient-heavy poster styling, no illustration, no 3D objects.
```
