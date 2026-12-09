# Portfolio Media

Status: supplied assets uploaded and database references established on 2026-11-29. The hero now renders its artwork and portrait directly from these database-backed media references.

## Source Folder

`D:\Personal\Projects\Portfolio Media`

The source files remain unchanged. Delivery copies live in the portfolio Blob store.

## Established Assets

| Source | Purpose | Delivery notes |
|---|---|---|
| `hero-artwork.jpg` | Hero artwork | 736 × 414 JPEG |
| Supplied hooded-developer illustration | Portrait | Optimized to an 800 × 800 WebP delivery copy |
| `full-stack-resume-anmol-singh.pdf` | Current resume | PDF, exposed in settings as `Anmol_Singh_Resume.pdf` |
| `crodonian-hero.png` | Crodonian cover | 1917 × 1020 PNG |
| `staywise-hero.png` | StayWise.ai cover | 1900 × 1031 PNG |
| `intervor-hero.png` | Intervor AI cover | 1897 × 1027 PNG |
| `generated/crodonian-2026-12/crodonian-studio-cover.png` | Crodonian edge-derived cover master | 2400 × 1500 PNG; WebP delivery copy |
| `generated/crodonian-2026-12/crodonian-services-system.png` | Crodonian services product-design master | 2400 × 1800 PNG; Nano Banana 2.1 design; WebP delivery copy |
| `generated/crodonian-2026-12/crodonian-project-intake.png` | Crodonian project-intake product-design master | 2400 × 1800 PNG; Nano Banana 2.1 design; WebP delivery copy |

## References

- Hero artwork and portrait media IDs are assigned in Site Settings.
- Current portrait media ID: `6b0c149a12a38717326fbda5`. The previous `me.png` portrait remains in media history but is no longer referenced.
- Resume media ID, public filename and source modification time are assigned in Site Settings.
- Cover media IDs are assigned to the Crodonian, StayWise and Intervor project records.
- Current Crodonian media IDs: cover `6b1831bf347f69a588ad44d5`; gallery `6b1831c2347f69a588ad44d6` and `6b1831c4347f69a588ad44d7`. The gallery images use brand-free Nano Banana 2.1 product-design mockups; all previous Crodonian images remain stored and unreferenced.
- Approved Crodonian source images, clean UI references, exact prompts, AI Studio provenance, and layout preview are archived under `D:\Personal\Projects\Portfolio Media\generated\crodonian-2026-12\source`, `reference`, and `prompts`.
- The Media Library reports each asset as referenced, preventing accidental trash.

## Public Rendering

- The home hero resolves the artwork and portrait through `MediaAsset` and uses Next.js image optimization from the configured Vercel Blob hostname.
- Project covers render in the home and `/projects` showcases from their database references; the resume remains ready for its download route.
- Hero media references are preserved by the preview seed and by the hero-content backfill.

## Image Delivery

- Production keeps Next.js SSRF protection enabled.
- Local development allows private-IP image resolution because this machine's network resolves the public Blob hostname through NAT64.
- Blob media is public-read and delivered from Vercel's CDN.

## Music Intake

- The licensed music library path is `D:\Personal\Projects\Portfolio Media\music`. It was not present on 2026-12-09, so the 15 approved track records were seeded without audio or cover references and public playback is cleanly disabled.
- Do not download, scrape or redistribute Spotify audio or artwork. Spotify Premium does not authorize a custom player. Only user-supplied licensed MP3/M4A files and cover images may be attached.
- Recommended layout: `punjabi/` and `hindi/` subfolders, audio named `Title - Artist.mp3` or `.m4a`, with an optional same-name cover in JPEG, PNG, WebP or AVIF. A root `manifest.json` can map exact files with `language`, `title`, `artist`, `audio` and `cover` fields.
- Dry-run the import with `npm run db:music:seed`; apply it with `npm run db:music:seed:apply`. The command is idempotent, uploads only present licensed files, reuses active MediaAssets by SHA-256 checksum, preserves existing media references and reports every missing file.
- Audio is limited to MP3/M4A at 25 MB. The browser uploads directly to Vercel Blob and the server verifies the Blob metadata, magic bytes and exact duration before creating the MediaAsset.
- Music cover and audio references protect their MediaAssets from trash. Deleting a track never deletes its library media.
