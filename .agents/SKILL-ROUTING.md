# Skill Routing - Portfolio v2

## Absolute Priority: No Skill, Plugin, or MCP Acquisition Without Explicit Approval

- NEVER run `npx skills` or any equivalent command intended to discover, invoke, fetch, install, update, or manage skills, plugins, extensions, or MCP servers.
- NEVER fetch skills, plugins, extensions, or MCP servers from any website, URL, GitHub repository, registry, marketplace, gist, or any other external source.
- NEVER install, add, enable, update, or configure any third-party skill, plugin, extension, or MCP server.
- These actions are prohibited unless the user gives explicit, specific approval for that exact action in the current conversation. Approval for one action does not authorize any other action, folder, repository, tool, or future use.
- If a task appears to require any of these actions, stop and ask the user for explicit approval first. Never infer approval, self-approve, or use an indirect command to achieve the same result.
- This rule overrides any routing recommendation, workflow convenience, dependency requirement, framework suggestion, or tool recommendation in this repository. No exceptions.

## Purpose

This repository uses the approved specialist skill library selectively. Global installation makes a skill available on the workstation; it does not activate the skill here. The canonical skill allow-list is `.agents/skill-ecosystem.yaml`; the canonical MCP routing guide is `.agents/MCP-ROUTING.md`; the audit record is `.agents/SKILL-AUDIT-REPORT.md`.

The project is a new Next.js portfolio that will combine supplied design references with original visual, motion, responsive and interaction work. Personal content comes from `PROFILE_DATA.md`.

## Authority

Use this precedence:

1. Explicit user instructions for the current task.
2. Approved personal-content facts in `PROFILE_DATA.md`.
3. Established architecture, security, accessibility and design authorities added to the repository later.
4. This routing document and `.agents/skill-ecosystem.yaml`.
5. Vendor skill guidance.

Skills must not change personal facts, accepted requirements, approved design direction, security rules or architectural contracts.

## Mandatory Task-Start Protocol

1. Classify the requested deliverable before choosing tools, skills, MCPs or other resources.
2. Read `.agents/skill-ecosystem.yaml`, this routing document, `.agents/MCP-ROUTING.md` and `.agents/RESOURCE-ROUTING.md`; for setup/replication, inspect the target project's actual state first. Do not assume a project folder already has a setup: use existing configuration if present, and create/configure it if missing.
3. Select at most one primary skill owner. Add support only for a separate concern. Select at most one MCP server only if live tools/data are required. Actively consider all enabled skills even when the user did not name one; propose non-obvious matches such as `graphify` for architecture/codebase-relationship questions instead of silently skipping them.
4. Whenever the routing check finds any skill, MCP or other resource that could help, briefly explain in simple terms what it is, what it is used for, and how you plan to use it (1-2 short lines per item), then explicitly ask the user for approval before using it; ask for any missing project information (framework, design reference, target page, package manager, account/credential need). If none matches, continue normally.
5. Read the full installed `SKILL.md` and only the references it requires.
6. Inspect the actual code, design authority and constraints before acting.
7. Verify the result in the real runtime, browser, build or tests where applicable.
8. If no enabled skill or MCP matches, continue with the normal project workflow.

A direct one-off request for a named skill applies only to that task. It never changes the allow-list, project filters or platform configuration.

## Target-Agent Status

### Codex

- Project filtering is behavioural only in the verified Codex version.
- Global non-enabled skills may remain visible in the model's skill list.
- The agent must obey `ENABLED_SKILL_IDS` even when another ecosystem skill is visible.
- Matt workflows `grill-with-docs`, `to-spec`, `implement`, `implement-spec`, `wayfinder` and `improve-codebase-architecture` are `CODEX_USER_INVOKED_ONLY`; do not claim the model can route to them.

### OpenCode

- Project filtering is behavioural only; OpenCode does not read `.agents/skills.json`.
- Global roots are `~/.config/opencode/skills` and `~/.agents/skills`; a skill ID in the first root overrides the second.
- OpenCode honours `disable-model-invocation: true`. Approved skills that need model visibility carry `metadata.opencode/autoinvoke: true`; Matt workflows with the disable flag stay user-invoked by ID.
- `prototype` is Emil's prototype; `mattpocock-prototype` is the renamed Matt prototype copy (OpenCode only).
- MCP servers are configured globally in `~/.config/opencode/opencode.json`; the project folder has no MCP config files.

### Antigravity

- Project filtering is applied through `.agents/skills.json`.
- The manifest excludes non-enabled six-family IDs and `ui-ux-pro-max` while preserving unrelated skills.
- Antigravity Orchestrator uses the same project routing and manifest. Subagents need the relevant routing files or explicit skill declarations.
- MCP servers are configured globally in `~/.gemini/config/mcp_config.json`; the project folder has no MCP config files.

## Enabled Skill IDs

- Design and visual content: `frontend-design`, `canvas-design`, `pptx`, `design-taste-frontend`, `taste-copywriting`, `impeccable`, `hallmark`.
- Motion and interaction: `emil-design-eng`, `animate`, `choreograph`, `animation-performance`, `animation-vocabulary`, `apple-design`, `gestures`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `remove-animations`, `pick-ui-library`, `mobile-native`, `break-ui`, `learn-taste`, `fix-layout-shift`, `write-swift`.
- UI research and prompt discovery: `find-me-a-prompt`, `ui-research`.
- Design systems and component libraries: `astryx`, `shadcn`, `migrate-radix-to-base`, `react-bits`.
- Design files and browser automation: `open-pencil`, `agent-browser`.
- Architecture and engineering: `graphify`, `grill-with-docs`, `to-spec`, `implement`, `implement-spec`, `wayfinder`, `tdd`, `diagnosing-bugs`, `codebase-design`, `domain-modeling`, `research`, `improve-codebase-architecture`, `code-review`, `pr`.
- Supporting non-family skill: `modern-web-guidance`.

Taste upstream currently ships `taste-skill` (installed under the ID `design-taste-frontend`) and `taste-copywriting`. Do not invent or reference unavailable Taste IDs. `taste-skill` is only an alias ID exposed by OpenCode because of the junction name.

## Canonical Routing Matrix

| Deliverable | Primary owner | Conditional support | Do not use |
| --- | --- | --- | --- |
| New visual direction, redesign or distinctive interface | `frontend-design` | `impeccable` after implementation; Emil only for real motion needs; `modern-web-guidance` for platform checks | Taste as competing design lead |
| Implement an approved direction or supplied visual reference | `design-taste-frontend` | `impeccable` critique; `mobile-native`, `break-ui`; Emil for motion | `frontend-design` unless direction must be reopened |
| Critique, audit or polish an existing interface | `impeccable` | `break-ui` or `mobile-native`; Matt `code-review` for code correctness | `frontend-design` without a redesign mandate |
| Kill generic AI-looking UI in a Claude Code / Codex / OpenCode project | `hallmark` | `impeccable` or the active design owner | Using it as a full product redesign without a design owner |
| Posters, static visual art, PNG/PDF artwork | `canvas-design` | `taste-copywriting` for copy only | Building interactive UI pages (use `frontend-design` / `design-taste-frontend`) |
| PowerPoint `.pptx`/`.potx` decks | `pptx` | `taste-copywriting` for slide copy; `impeccable` for web decks | Web UI implementation; unrelated render-only work |
| Website or interface copy | `taste-copywriting` | Active design owner; `hallmark` lint | Visual direction ownership by itself |
| Find applicable improvement prompts for a project | `find-me-a-prompt` | `tdd`; design owner after user picks a prompt | Running all prompts or unrelated code research |
| Research a UI pattern, component or interaction before building | `ui-research` | `modern-web-guidance`; `ui-research` may hand off to the design owner | General non-UI research (use `research`) |
| Build or change an Astryx design-system UI | `astryx` | `taste-copywriting`; `mobile-native`; `impeccable` critique | Non-Astryx projects; generic shadcn work unless Astryx is in use |
| Add, search, fix or style shadcn/ui components | `shadcn` | `react-bits` for motion components; `taste-copywriting` | Non-UI backend tasks; non-shadcn projects |
| Migrate Radix UI components to Base UI | `migrate-radix-to-base` | `shadcn`; `tdd` for regression checks | Greenfield components with no Radix code |
| Use React Bits animated components | `react-bits` | `shadcn` (registry/MCP); `emil-design-eng` for motion quality | Simple static UI with no motion need |
| Inspect, export or edit `.fig` / OpenPencil files | `open-pencil` | `ui-research`; `impeccable` for design critique | Live OpenPencil editor control unless the optional desktop app is running |
| Scripted browser testing or website automation | `agent-browser` | `browse` MCP for the user's real Chrome; `break-ui` for stress testing | Bypassing a site's access controls; simple curl/file work |
| Create a specific animation | `animate` | `choreograph` for coordinated sequences; `animation-performance` if jank appears | Taste/Anthropic unless broader design work is included |
| Coordinate several animated elements | `choreograph` | `animate`, `animation-performance` | Treating each animation as unrelated |
| Diagnose animation jank | `animation-performance` | Matt `diagnosing-bugs` for runtime causes | Visual redesign by default |
| Name or specify a vague motion effect | `animation-vocabulary` | `animate` after terminology is clear | Using it as an implementation workflow |
| Mobile-web touch, viewport or safe-area polish | `mobile-native` | `impeccable`; `break-ui` | Expo-only `animate-expo` |
| Gesture-driven interaction | `gestures` | `animate`; `choreograph` | Generic design skill alone |
| Test UI with worst-case content | `break-ui` | `tdd` for regression tests; `impeccable` for visual fixes | Treating stress testing as a full design audit |
| Find where motion would help | `find-animation-opportunities` | `animate` after approval | Adding motion everywhere |
| Remove excessive or distracting motion | `remove-animations` | `review-animations` | Replacing removed motion without need |
| Review existing motion quality | `review-animations` | `animation-performance`; Matt `code-review` separately | Impeccable as motion review |
| Broad motion-quality audit | `improve-animations` | `find-animation-opportunities` or `remove-animations` only if needed | Implementing every recommendation at once |
| Select a UI library | `pick-ui-library` | `research` for external claims | Installing a library without approval |
| Capture approved design corrections | `learn-taste` | `impeccable` or the active design owner | Rewriting design authorities without review |
| Trace relationships or architecture | `graphify` | `codebase-design` or `improve-codebase-architecture` when requested | Design skills for code-only questions |
| Clarify uncertain requirements | `grill-with-docs` | Graphify for existing-code facts | Design work before scope is stable |
| Turn settled discussion into a spec | `to-spec` | Graphify to verify implementation facts | Reopening accepted decisions |
| Implement an approved scoped task | `implement` or `implement-spec` | One design skill for separate UI work; `tdd` | Unapproved architecture changes |
| Plan large multi-session work | `wayfinder` | `to-spec`, `implement-spec` | Using it for a small task |
| Test-first feature or bug fix | `tdd` | `diagnosing-bugs` | Treating `break-ui` as automated testing |
| Difficult bug or regression | `diagnosing-bugs` | Graphify; `animation-performance` for motion causes | Design-family primary ownership |
| Deep module or interface design | `codebase-design` | `domain-modeling` | Visual redesign |
| Establish domain language and invariants | `domain-modeling` | `glossary` updates if present | Inventing business rules |
| Architecture improvement audit | `improve-codebase-architecture` | `codebase-design`, Graphify | Unapproved refactor execution |
| Research a technical question | `research` | `modern-web-guidance` for browser facts | Treating an unverified answer as authoritative |
| Review a code diff | `code-review` | `review-animations` for a separate motion review | Impeccable as code review |
| Prepare a pull request | `pr` | `code-review`; approved tests | Publishing or pushing without approval |
| Pure modern-web platform question | `modern-web-guidance` | None | Design-family ownership |
| User-facing frontend implementation | One design family | `modern-web-guidance`; one narrow Emil skill; Matt for engineering | Multiple design families as co-owners |
| Backend, database, CI, deployment or infrastructure | Normal engineering workflow | Matt only when its specific workflow applies; Graphify for relationships | All design and motion skills |
| No matching skill | Normal workflow | None | Forcing a skill |

## Design Ownership Tie-Break

- `frontend-design` owns the visual direction when the direction itself must be established.
- `design-taste-frontend` owns visual execution when an approved direction or reference exists.
- `impeccable` owns critique, audit and targeted refinement of an existing interface.
- Emil owns motion, gestures, interaction quality, mobile-web detail and UI stress testing.
- Matt owns engineering process and correctness. Graphify owns graph-based codebase exploration.

Only one visual owner may lead a deliverable. Other design skills may join for a separate concern, not to compete for direction.

## Selected-Skill Triggers and Negative Triggers

| Skill | Use when | Do not use when |
| --- | --- | --- |
| `frontend-design` | New interface or redesign needs a distinctive visual point of view | Backend-only work; small fix under an approved direction; code review |
| `canvas-design` | Poster, static artwork or PNG/PDF visual piece | Interactive UI page, web app, or code review |
| `pptx` | Creating, editing, reading or validating a `.pptx`/`.potx` deck | Web presentation; no PowerPoint artifact involved |
| `design-taste-frontend` | Implementing an approved reference, design language or visual system | Requirements are unclear; backend-only; direction itself must be reopened |
| `taste-copywriting` | Writing or editing website/interface copy | Visual direction or code implementation ownership |
| `impeccable` | Critique, audit or refine a specific existing UI | General code review; backend; replacing requirements |
| `hallmark` | Removing generic AI design habits and enforcing Hallmark design gates | Backend-only work; replacing requirements; when another design owner already leads without a lint/review need |
| `find-me-a-prompt` | User wants prompt recommendations/audit for an existing project | No project context; user wants direct implementation |
| `ui-research` | User wants UI references/prior art before building | General technical research unrelated to interfaces |
| `astryx` | Project uses Astryx or explicitly needs Astryx design-system UI | Non-Astryx project without approval to adopt Astryx |
| `shadcn` | Project uses shadcn/ui or needs registry/component operations | Backend-only; non-UI work; unrelated component libraries |
| `migrate-radix-to-base` | Migrating React components from Radix UI to Base UI | New component work with no Radix migration |
| `react-bits` | Adding or adapting React Bits components/effects | Static UI with no motion component need; licensing/approval unclear |
| `open-pencil` | Inspecting/exporting/editing `.fig` or OpenPencil files | Live editor control without the optional desktop app running |
| `agent-browser` | Scripted browser automation/testing, CLI-only workflow | Real-Chrome work where `browse` MCP is available; private pages without permission |
| `fix-layout-shift` | Layout shifts, CLS, jumping content or flicker | Backend/runtime bug unrelated to layout stability |
| `emil-design-eng` | Interaction quality needs design-engineering judgement | Visual direction is the main problem; backend work |
| `animate` | A specific animation must be designed and built | Motion should be removed; no real interaction need |
| `choreograph` | Multiple elements must read as one sequence | A single independent animation is sufficient |
| `animation-performance` | Motion drops frames, janks or misses frame budget | The issue is purely visual or backend-related |
| `animation-vocabulary` | A vague motion description needs an exact term | The task is implementation rather than terminology |
| `apple-design` | Brief explicitly calls for Apple-style interface or motion principles | It is being used as a generic default |
| `gestures` | Drag, swipe, sheet, fling or direct manipulation is required | Motion is decorative or click-only |
| `review-animations` | Existing motion quality needs strict review | General code review or backend diagnosis |
| `improve-animations` | App-wide motion audit is requested | One narrow animation issue exists |
| `find-animation-opportunities` | Motion opportunities must be identified before implementation | Existing motion is already excessive |
| `remove-animations` | Motion is distracting, excessive or harmful to frequency-of-use | New motion is actually required |
| `pick-ui-library` | A component or library choice must be made | The library is already decided or installation is unauthorized |
| `mobile-native` | Mobile-web touch, viewport, safe-area or input behaviour needs polish | Native Expo/React Native work exists (`animate-expo`) |
| `break-ui` | Worst-case content and edge cases should be stress-tested | Automated regression tests are the actual need |
| `learn-taste` | The user approves durable design corrections worth preserving | The user is only making a one-off stylistic choice |
| `graphify` | Cross-file relationships or architecture matter | A simple file search is enough or the graph is stale |
| `modern-web-guidance` | Modern HTML/CSS/browser/accessibility/performance guidance is needed | It would replace visual direction or product judgement |
| `grill-with-docs` | Requirements or domain understanding are genuinely unclear | Decisions are already settled |
| `to-spec` | Discussion is settled and needs a precise technical specification | Scope is still changing materially |
| `implement` | An approved scoped task is ready for execution | No approved scope exists |
| `implement-spec` | An approved spec or ticket plan is ready for execution | The spec is incomplete or unapproved |
| `wayfinder` | Work is too large for one session and needs dependency mapping | The task is small or already specified |
| `tdd` | Test-first implementation or regression protection is needed | No executable test surface exists |
| `diagnosing-bugs` | A difficult bug or performance regression needs structured diagnosis | The fix is already known and trivial |
| `codebase-design` | Module boundaries or interfaces need design work | The task is visual implementation only |
| `domain-modeling` | Domain terms, entities or invariants must be clarified | The issue is purely visual |
| `research` | Primary-source technical investigation is needed | The answer is already established in project authority |
| `improve-codebase-architecture` | A deliberate architecture audit is requested | Unrelated feature implementation is in progress |
| `code-review` | A defined diff must be reviewed for standards and spec fit | The user wants visual critique only |
| `pr` | A pull request description or preparation is required | Publishing or pushing without approval |

## MCP Routing

The full MCP policy, server table, config paths and prompt-time rules live in `.agents/MCP-ROUTING.md`. Summary:

- `shadcn` MCP → shadcn/ui registry, component search/docs/install; all three agents via project config.
- `dembrandt` MCP → live website design-token/colour/typography extraction; all three agents via project config; local mode only (no API key).
- `browse` MCP → real Chrome tabs/snapshots/screenshots; OpenCode global + project configs for all three agents.
- Never configure API-key MCPs in this project: **Figma Context MCP** (`FIGMA_API_KEY`) and **Excalidraw+ MCP** (Excalidraw+ OAuth/API key); **Penpot MCP** needs a Penpot account/instance; **OpenPencil MCP** needs the optional desktop app. See `.agents/MCP-ROUTING.md`.
- For every prompt, decide if live MCP tools are actually needed; use at most one primary MCP and never fabricate its output.

## Frontend Completion Rule

Frontend work is not complete until the rendered result has been checked at relevant desktop and mobile sizes, including hierarchy, responsiveness, focus states, reduced motion and obvious runtime errors. When available, use the real browser and project build.

## Graphify Rules

- Query a current graph before rebuilding.
- Create `.graphifyignore` before the first build, covering dependencies, generated output, secrets, caches and vendor folders.
- Prefer deterministic extraction: `graphify update . --no-cluster`.
- Add `graphify cluster-only . --no-label` only when a report or visualization is needed.
- Inspect `graphify-out/manifest.json` for sensitive paths.
- After any work that changes source or documentation files covered by the graph, automatically run `graphify update . --no-cluster` before reporting done; routine deterministic refresh needs no extra approval. Skip only configuration-only changes.
- If `graphify-out/` is missing or a task needs codebase relationship/architecture tracing, proactively tell the user Graphify could help, briefly explain what it is/used for/how, and ask before creating the first graph.
- Do not rebuild for configuration-only changes.
- Do not use semantic/LLM enrichment, external providers, watchers, hooks or MCP integrations without separate approval.

## Exclusions

- Never use `ui-ux-pro-max` or the other skills in that excluded family (`design`, `design-system`, `brand`, `banner-design`, `slides`, `ui-styling` from the same repo).
- Do not use `animate-expo` in this web-only project.
- Do not use `ask-emil` or `ask-matt` as secondary routers.
- Do not use `ask-sonner` unless Sonner is explicitly adopted and the allow-list is updated.
- Do not use either `prototype` implementation (Emil `prototype` or `mattpocock-prototype`) because the IDs collide semantically; use a direct, approved workflow instead.
- Do not use triage, ticket, retrospective, handoff, teaching or wizard workflows unless the user explicitly requests and the registry is updated.
- Do not install or configure the API-key MCPs listed in `.agents/MCP-ROUTING.md`; they are intentionally skipped.

## Validation and Reporting

Report actual evidence separately for package presence, agent discovery, project opt-in, skill loading, MCP loading, workflow compatibility and final runtime verification. Do not claim technical project isolation for Codex or OpenCode (both rely on behavioural routing for project opt-in). Do not claim Antigravity filtering without checking the loaded manifest or Customizations view.
