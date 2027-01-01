# Resource Routing - Portfolio v2

This file is the project-scoped guide for non-skill X-post tools, apps, libraries and design resources. Read it at the start of every prompt alongside `.agents/skill-ecosystem.yaml`, `.agents/SKILL-ROUTING.md` and `.agents/MCP-ROUTING.md`.

## Prompt-Time Rule

Before using any resource below:

1. Check this file and the task requirements.
2. Decide whether the resource is actually useful for the task.
3. If it is useful, explain in **simple, short terms**:
   - **what it is** (one line)
   - **what it is used for** (one line)
   - **how you plan to use it** (one line)
4. Ask the user for approval before using it. If project-local installation or a new dependency is needed, ask separately and do not install without approval.
5. If no resource is useful, continue with the normal workflow and do not mention it unnecessarily.

Never store secrets, API keys, tokens or account credentials in this file. Never use excluded `ui-ux-pro-max` resources.

## Resource Table

| Resource | Link | What it is | Used for | How to use / project install |
|---|---|---|---|---|
| DESIGN.md | https://github.com/google-labs-code/design.md | Markdown format + CLI for a design system (colors, type, spacing, components) | Giving agents one consistent brand/design spec | `npx @google/design.md lint DESIGN.md`; `npx @google/design.md export --format css-tailwind DESIGN.md > theme.css`; `npx @google/design.md export --format dtcg DESIGN.md > tokens.json`. No project `DESIGN.md` exists here; do not add a conflicting one over `docs/design/DESIGN-DIRECTION.md` without approval |
| awesome-design-md | https://github.com/VoltAgent/awesome-design-md | Collection of ready `DESIGN.md` files for popular brands | Inspiration/reference for design-system rules | No install; browse/copy a reference file only if useful. Not installed in this project |
| shadcn/ui | https://github.com/shadcn-ui/ui | React component library + CLI + registry; skills `shadcn` and `migrate-radix-to-base` installed | Adding/searching/fixing shadcn components and registries | MCP `shadcn` already configured in this project (`shadcn@4.24.1`); project has no `components.json` yet, so `npx shadcn@latest init` is required before component operations; `npx shadcn@latest add <component>` adds components |
| React Bits | https://github.com/DavidHDev/react-bits | Animated React component registry; skill `react-bits` installed | Animated text, backgrounds, cards, loaders, galleries | Use shadcn MCP with registry `https://reactbits.dev/r/registry.json` or add it to `components.json`; components are copied into the project and may add per-component packages after approval |
| Astryx | https://github.com/meta/astryx | Meta open-source design system + UI library | Building UI only in projects that adopt Astryx | Global CLI `astryx` 0.7.36 + skill installed. Project use needs React 19+ and `npm install @astryxdesign/core @astryxdesign/theme-neutral @stylexjs/stylex`; `astryx component <Name>` / `astryx template <Block>`; not currently used in Portfolio v2 |
| Dembrandt | https://github.com/dembrandt/dembrandt | Design-token extractor CLI + MCP | Extracting colors, typography, spacing, components, tokens, DESIGN.md from a live website; design QA | MCP `dembrandt` configured (`dembrandt@0.50.0`, local mode); Playwright Chromium installed; CLI `npx -y dembrandt@0.50.0 <url>` with optional `--design-md`, `--dtcg`, `--shadcn`, `--tailwind`. No API key; do not configure cloud `DEMBRANDT_KEY` |
| rembg | https://github.com/danielgatis/rembg | Python background-removal library/CLI | Removing image backgrounds for photos/headshots/product images | Not installed. Install only for a real image task after approval: `pip install "rembg[cpu,cli]"` (or venv), then `rembg i input.png output.png`; models download on first use |
| Excalidraw | https://github.com/excalidraw/excalidraw | Open-source hand-drawn whiteboard/diagram app | Flowcharts, architecture sketches, wireframes | No account needed: `npx @excalidraw/cli render drawing.excalidraw --out drawing.png` or `npx @excalidraw/cli mermaid flow.mmd --out flow.excalidraw`. Excalidraw+ MCP is not configured (needs account/OAuth/API key); open-source `excalidraw/excalidraw-mcp` needs separate hosting |
| Penpot | https://github.com/penpot/penpot | Open-source design/prototyping platform for teams | Team design files and prototyping if Penpot is adopted | Not installed/used here. Penpot MCP requires a running account/instance/auth and is not configured; use only if the project deliberately adopts Penpot |
| OpenPencil | https://github.com/open-pencil/open-pencil | AI-native Figma alternative + CLI + optional desktop editor/MCP | Inspect/export/convert/analyze `.fig`/`.pen` design files; extract tokens | Global CLI `openpencil` 0.19.0 + skill installed. Headless example: `openpencil info design.fig`, `openpencil tree design.fig`, `openpencil export design.fig -o out.png`, `openpencil tokens design.fig --format dtcg --out tokens`. Desktop app and OpenPencil MCP are optional/not installed; web app: https://cloud.openpencil.dev |
| agent-browser | https://github.com/vercel-labs/agent-browser | Browser automation CLI + skill | Scripted website testing, snapshots, clicks, forms, QA | Global `agent-browser` 0.45.1 + skill installed; uses system Chrome. Examples: `agent-browser open <url>`, `agent-browser snapshot -i`, `agent-browser click @e1`. Prefer `browse` MCP for the user's real Chrome with existing logins |
| ui-ux-pro-max | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill | Excluded skill family | Not allowed | Do not use, install, route to or fall back to it or its related skills |

## Status Notes

- MCP servers are configured globally in `~/.config/opencode/opencode.json`, `~/.codex/config.toml` and `~/.gemini/config/mcp_config.json`; MCP rules live in `.agents/MCP-ROUTING.md`. This project keeps only routing files.
- Global skills live in `~/.agents/skills` with OpenCode overrides in `~/.config/opencode/skills` and Antigravity junctions in `~/.gemini/config/skills`.
- Skills and MCPs are covered by `.agents/SKILL-ROUTING.md` and `.agents/MCP-ROUTING.md`; this file covers non-skill resources only.
- Before installing/reconfiguring any third-party resource or project dependency, get explicit user approval and follow the audit/update rules in the project's skill ecosystem setup.
