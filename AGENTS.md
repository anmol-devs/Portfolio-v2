# Agent Instructions - Portfolio v2

## Project State

- This is a new Next.js portfolio workspace; application code has not been scaffolded yet.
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
