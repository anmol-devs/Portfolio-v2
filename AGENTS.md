# Agent Instructions - Portfolio v2

## Absolute Priority: No Skill, Plugin, or MCP Acquisition Without Explicit Approval

- NEVER run `npx skills` or any equivalent command intended to discover, invoke, fetch, install, update, or manage skills, plugins, extensions, or MCP servers.
- NEVER fetch skills, plugins, extensions, or MCP servers from any website, URL, GitHub repository, registry, marketplace, gist, or any other external source.
- NEVER install, add, enable, update, or configure any third-party skill, plugin, extension, or MCP server.
- These actions are prohibited unless the user gives explicit, specific approval for that exact action in the current conversation. Approval for one action does not authorize any other action, folder, repository, tool, or future use.
- If a task appears to require any of these actions, stop and ask the user for explicit approval first. Never infer approval, self-approve, or use an indirect command to achieve the same result.
- This rule applies in this repository and every session, and takes precedence over workflow convenience, repository conventions, dependencies, framework suggestions, or tool recommendations. No exceptions.

## Project State

- This repository contains the active Next.js portfolio application.
- `PROFILE_DATA.md` is the authoritative source for Anmol Singh's personal content until a replacement content source is approved.
- Do not alter personal facts, contact details, social links, project history, or achievements without explicit user direction.

## Skill Ecosystem Gate

At the start of every task:

1. Read `.agents/skill-ecosystem.yaml` and `.agents/SKILL-ROUTING.md`.
2. Classify the deliverable before selecting tools or skills.
3. Use an ecosystem skill only when `ECOSYSTEM_STATUS` is `ENABLED` and the exact, case-sensitive skill ID appears in `ENABLED_SKILL_IDS`.
4. Choose at most one primary skill owner for the deliverable. Supporting skills must address a separate concern.
5. If no enabled skill matches, or the registry is absent, disabled, unreadable, or invalid, continue with the normal workflow.
6. A one-off request to use a named skill does not authorize changing the registry, allow-list, project filters, or platform configuration.

`modern-web-guidance` is approved as a supporting skill outside the six-family ecosystem. Use it for current HTML, CSS, browser API, accessibility, responsive-behaviour, and web-performance guidance. It must not own visual direction.

## Frontend Ownership

- New interface or redesign with no approved visual direction: `frontend-design`.
- Implementation from an approved direction or reference: `design-taste-frontend`.
- Critique, audit, or targeted polish of an existing interface: `impeccable`.
- Motion, gestures, mobile-web behaviour, animation performance, or UI stress testing: the narrowest relevant Emil skill.
- Matt Pocock skills own engineering process, specifications, implementation governance, testing, diagnosis, and code review.
- Graphify owns graph-informed codebase exploration and relationship tracing.

For user-facing frontend work, design remains primary; Matt and Graphify are supporting owners only.

## Exclusions and Safety

- Never select, invoke, route to, or fall back to `ui-ux-pro-max`.
- Do not create project-local vendor skill copies unless a verified platform limitation requires one.
- Do not run project initializers, generate design-system documents, connect external trackers, install app dependencies, create hooks/watchers, or configure external services unless the user requests that specific work.
- Codex project selection is behavioural through this file and the registry. Antigravity uses `.agents/skills.json` for technical project filtering.

## Repository Hygiene

- Never commit or push generated, temporary, debug, secret, cache, or local-only files. This includes `.artifacts/`, `.next/`, `node_modules/`, `graphify-out/`, `test-results/`, `playwright-report/`, `coverage/`, `tsconfig.tsbuildinfo`, `next-env.d.ts`, environment files, logs, browser profiles, screenshots created for debugging, and one-off diagnostic scripts.
- `.gitignore` is the baseline, not a substitute for review. Before every commit, inspect `git status` and confirm only intentional source, tests, required configuration, and documentation are included.
- If a generated path is not ignored, add it to `.gitignore`; if it is already tracked, remove it from the index without deleting the local working copy.
- Do not commit media binaries or generated project images to the repository. Upload them through the Media Library and reference them from MongoDB/Blob storage unless explicitly instructed otherwise.

## Project Image System

- Read `docs/design/PROJECT-IMAGE-SYSTEM.md` before creating or replacing project imagery.
- Each project uses three images: one main artwork and two supporting product designs.
- Main artwork is derived only from the project's logo/identity edges: no filled logo background, no complete logo placement, no text, and the subject stays near the approved reference scale with ample negative space.
- Supporting images require `Nano Banana 2.1` through Google AI Studio (`gemini-nano-banana-2.1`), `4:3`, `2K`, and `Images only`, using a clean real-product UI reference. They are App Store-style product designs, not abstract artwork.
- Preserve the supplied product UI; never invent dashboards, branding, URLs, marketing copy, badges, or decorative geometry. Regenerate only the failed image with one targeted correction if needed.
- Wait for a genuine generated 4:3 result; never save the uploaded reference thumbnail as the output. Finalize supporting images at `2400 × 1800`, WebP quality `92`, and verify them on desktop and mobile.
- The homepage glass folder uses its established cobalt-blue artwork. Do not replace it with project imagery, and do not render visible title/category wording on the project sheets.

## Portfolio Media

- The user-supplied source library is `D:\Personal\Projects\Portfolio Media`; keep original masters there and use the Media Library/Blob store for delivery.
- Current media references and IDs are documented in `docs/ops/PORTFOLIO-MEDIA.md`; treat that file as the source of truth rather than duplicating changing IDs here.
- The approved Crodonian source images, raw and clean UI references, logo, exact prompts, generation script, layout preview, and AI Studio provenance are archived under `D:\Personal\Projects\Portfolio Media\generated\crodonian-2026-12\source`, `reference`, and `prompts`.
- Preserve previous media records when replacing an asset. Update only the intended project/settings references, verify the resulting Blob URLs in the rendered site, and retain old records as unreferenced history.

## Graphify

- Do not build or update the graph during the initial skill setup.
- Before the first build, create `.graphifyignore` covering generated output, dependencies, secrets, caches, and vendor folders.
- Prefer `graphify update . --no-cluster`, then `graphify cluster-only . --no-label` only if a report or visualization is needed.
- After source or documentation changes that belong in the graph, run `graphify update .`.
- Do not rebuild for configuration-only changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
