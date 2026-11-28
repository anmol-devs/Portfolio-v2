# Skill Preflight Requirements

Verified against the installed global skill resources on 2026-11-28.

## Before Frontend Work

### `design-taste-frontend`

- No project initializer command.
- Requires Node 22+ and Chrome, Edge or Chromium; ffmpeg is optional.
- Uses a Stop hook and browser gate scripts from its installed folder.
- Browser checks may create `.taste-skill` artifacts; keep them out of source control and Graphify unless explicitly reviewed.
- Read the complete `SKILL.md` and the references required by the specific page before editing.
- Follow project and user requirements first when vendor house rules conflict with an approved visual direction.

### `impeccable`

- Run `impeccable context` once per working session while the working directory is the project root.
- For the first design/implementation surface, run the project `init` workflow to capture `PRODUCT.md` unless the existing project documents already satisfy that purpose.
- Use `document` only when a durable `DESIGN.md` derived from implementation is useful.
- Existing `PRODUCT.md` and `DESIGN.md` must be preserved and reconciled, never blindly replaced.
- Use the installed `.agents/skills/impeccable/scripts/impeccable.cmd` on Windows when the shell launcher is unavailable.
- Do not run `init`, `document` or `extract` as a side effect of an unrelated design task.

### `modern-web-guidance`

- No project initializer or local installation.
- Requires network access and `npx` for `search` and `retrieve` commands.
- Search immediately before each HTML/CSS/client-side implementation task and retrieve the applicable guide.
- Disclose which modern-web guides shaped code in the final response.

## Motion Skills

- `animate`, `choreograph`, `emil-design-eng`, `mobile-native`, `break-ui` and `review-animations` require no project initialization.
- Read the complete selected skill immediately before use.
- Use the cheapest suitable implementation; do not add a library when CSS is sufficient.
- Motion must be checked against real rendered behaviour.

## Graphify

- No project initializer is required.
- CLI availability must be verified before use.
- Create `.graphifyignore` before the first project graph build.
- Do not build a graph until application code exists and the graph has a real use.
- After code/document changes that belong in the graph, run `graphify update .`.

## Matt Pocock Workflows

- `grill-with-docs`, `grilling`, `domain-modeling`, `to-spec`, `implement`, `tdd`, `diagnosing-bugs`, `code-review` and related skills require no global initializer.
- `setup-matt-pocock-skills` is per-project and inactive for this project; do not run it unless tracker/domain-doc support is explicitly requested.
- Codex user-invoked-only workflows cannot be auto-routed by the model.

## Project Initialization Status

- Skill installations and routing: complete.
- Impeccable project context/init: deferred until the public UI phase begins.
- Graphify project graph: deferred until application code exists.
- Design-taste browser gate: ready because Node and Chrome are installed; run during UI implementation.
