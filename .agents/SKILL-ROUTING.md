# Skill Routing - Portfolio v2

## Absolute Priority: No Skill, Plugin, or MCP Acquisition Without Explicit Approval

- NEVER run `npx skills` or any equivalent command intended to discover, invoke, fetch, install, update, or manage skills, plugins, extensions, or MCP servers.
- NEVER fetch skills, plugins, extensions, or MCP servers from any website, URL, GitHub repository, registry, marketplace, gist, or any other external source.
- NEVER install, add, enable, update, or configure any third-party skill, plugin, extension, or MCP server.
- These actions are prohibited unless the user gives explicit, specific approval for that exact action in the current conversation. Approval for one action does not authorize any other action, folder, repository, tool, or future use.
- If a task appears to require any of these actions, stop and ask the user for explicit approval first. Never infer approval, self-approve, or use an indirect command to achieve the same result.
- This rule overrides any routing recommendation, workflow convenience, dependency requirement, framework suggestion, or tool recommendation in this repository. No exceptions.

## Purpose

This repository uses the approved specialist skill library selectively. Global installation makes a skill available on the workstation; it does not activate the skill here. The canonical allow-list is `.agents/skill-ecosystem.yaml`.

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

1. Classify the requested deliverable before choosing tools.
2. Read `.agents/skill-ecosystem.yaml` and this routing document.
3. Select at most one primary owner. Add support only for a separate concern.
4. Read the full installed `SKILL.md` and only the references it requires.
5. Inspect the actual code, design authority and constraints before acting.
6. Verify the result in the real runtime, browser, build or tests where applicable.
7. If no enabled skill matches, continue with the normal project workflow.

A direct one-off request for a named skill applies only to that task. It never changes the allow-list, project filters or platform configuration.

## Target-Agent Status

### Codex

- Project filtering is behavioural only in the verified Codex version.
- Global non-enabled skills may remain visible in the model's skill list.
- The agent must obey `ENABLED_SKILL_IDS` even when another ecosystem skill is visible.
- Matt workflows `grill-with-docs`, `to-spec`, `implement`, `implement-spec`, `wayfinder` and `improve-codebase-architecture` are `CODEX_USER_INVOKED_ONLY`; do not claim the model can route to them.

### Antigravity

- Project filtering is applied through `.agents/skills.json`.
- The manifest excludes non-enabled six-family IDs and `ui-ux-pro-max` while preserving unrelated skills.
- Antigravity Orchestrator uses the same project routing and manifest. Subagents need the relevant routing files or explicit skill declarations.

## Enabled Skill IDs

- Design: `frontend-design`, `design-taste-frontend`, `impeccable`.
- Motion and interaction: `emil-design-eng`, `animate`, `choreograph`, `animation-performance`, `animation-vocabulary`, `apple-design`, `gestures`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `remove-animations`, `pick-ui-library`, `mobile-native`, `break-ui`, `learn-taste`.
- Architecture and engineering: `graphify`, `grill-with-docs`, `to-spec`, `implement`, `implement-spec`, `wayfinder`, `tdd`, `diagnosing-bugs`, `codebase-design`, `domain-modeling`, `research`, `improve-codebase-architecture`, `code-review`, `pr`.
- Supporting non-family skill: `modern-web-guidance`.

Taste currently exposes only `design-taste-frontend` upstream. Do not invent or reference unavailable Taste IDs.

## Canonical Routing Matrix

| Deliverable | Primary owner | Conditional support | Do not use |
| --- | --- | --- | --- |
| New visual direction, redesign or distinctive interface | `frontend-design` | `impeccable` after implementation; Emil only for real motion needs; `modern-web-guidance` for platform checks | Taste as competing design lead |
| Implement an approved direction or supplied visual reference | `design-taste-frontend` | `impeccable` critique; `mobile-native`, `break-ui`; Emil for motion | `frontend-design` unless direction must be reopened |
| Critique, audit or polish an existing interface | `impeccable` | `break-ui` or `mobile-native`; Matt `code-review` for code correctness | `frontend-design` without a redesign mandate |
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
| `design-taste-frontend` | Implementing an approved reference, design language or visual system | Requirements are unclear; backend-only; direction itself must be reopened |
| `impeccable` | Critique, audit or refine a specific existing UI | General code review; backend; replacing requirements |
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

## Frontend Completion Rule

Frontend work is not complete until the rendered result has been checked at relevant desktop and mobile sizes, including hierarchy, responsiveness, focus states, reduced motion and obvious runtime errors. When available, use the real browser and project build.

## Graphify Rules

- Query a current graph before rebuilding.
- Create `.graphifyignore` before the first build, covering dependencies, generated output, secrets, caches and vendor folders.
- Prefer deterministic extraction: `graphify update . --no-cluster`.
- Add `graphify cluster-only . --no-label` only when a report or visualization is needed.
- Inspect `graphify-out/manifest.json` for sensitive paths.
- After source or documentation changes that belong in the graph, run `graphify update .`.
- Do not rebuild for configuration-only changes.
- Do not use semantic/LLM enrichment, external providers, watchers, hooks or MCP integrations without separate approval.

## Exclusions

- Never use `ui-ux-pro-max`.
- Do not use `animate-expo` in this web-only project.
- Do not use `ask-emil` or `ask-matt` as secondary routers.
- Do not use `ask-sonner` unless Sonner is explicitly adopted and the allow-list is updated.
- Do not use either `prototype` implementation because the Emil and Matt IDs collide; use a direct, approved workflow instead.
- Do not use triage, ticket, retrospective, handoff, teaching or wizard workflows unless the user explicitly requests and the registry is updated.

## Validation and Reporting

Report actual evidence separately for package presence, agent discovery, project opt-in, skill loading, workflow compatibility and final runtime verification. Do not claim technical project isolation for Codex. Do not claim Antigravity filtering without checking the loaded manifest or Customizations view.
