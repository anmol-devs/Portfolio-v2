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
| `generated/crodonian-2026-12/crodonian-studio-cover.png` | Crodonian studio cover master | 2400 × 1600 PNG; WebP delivery copy |
| `generated/crodonian-2026-12/crodonian-services-system.png` | Crodonian services feature master | 2400 × 1800 PNG; WebP delivery copy |
| `generated/crodonian-2026-12/crodonian-project-intake.png` | Crodonian project-intake feature master | 2400 × 1800 PNG; WebP delivery copy |

## References

- Hero artwork and portrait media IDs are assigned in Site Settings.
- Current portrait media ID: `6b0c149a12a38717326fbda5`. The previous `me.png` portrait remains in media history but is no longer referenced.
- Resume media ID, public filename and source modification time are assigned in Site Settings.
- Cover media IDs are assigned to the Crodonian, StayWise and Intervor project records.
- Current Crodonian media IDs: cover `6b181209cb5e70ad5316e4dc`; gallery `6b1816e775e72a309c58bca2` and `6b1816ea75e72a309c58bca3`. The gallery images use brand-free product crops; all previous Crodonian images remain stored and unreferenced.
- The Media Library reports each asset as referenced, preventing accidental trash.

## Public Rendering

- The home hero resolves the artwork and portrait through `MediaAsset` and uses Next.js image optimization from the configured Vercel Blob hostname.
- Project covers render in the home and `/projects` showcases from their database references; the resume remains ready for its download route.
- Hero media references are preserved by the preview seed and by the hero-content backfill.

## Image Delivery

- Production keeps Next.js SSRF protection enabled.
- Local development allows private-IP image resolution because this machine's network resolves the public Blob hostname through NAT64.
- Blob media is public-read and delivered from Vercel's CDN.
