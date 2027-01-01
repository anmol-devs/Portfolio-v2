# Skill and MCP Security Audit Report

**Project:** Portfolio v2  
**Date:** 2027-01-01  
**Scope:** All skills present in `~/.agents/skills`, `~/.config/opencode/skills`, `~/.gemini/config/skills`, the Matt Pocock plugin copy in `~/.config/opencode/skills`, the new/updated skills from the X post (`https://x.com/ivy0xbt/status/2136518159997804744`), and the companion npm packages used by the newly installed skills/MCPs.

## Method

1. **Source pinning:** Every updated or newly installed skill was cloned from its official GitHub repository at a recorded commit SHA (table below).
2. **Quarantine review:** New downloads were inspected in `%TEMP%\opencode\skill-audit` before being copied into `~/.agents/skills`. Nothing was executed from a downloaded skill during the audit.
3. **File inventory:** Every skill was scanned for scripts, executables, binaries, fonts, archives, hidden files, symlinks and junctions.
4. **Static pattern scan:** All text files were scanned for:
   - download/execute chains (`irm`, `iwr`, `Invoke-Expression`, `iex`, `curl | sh`, encoded PowerShell, base64 decode, `eval`, `new Function`, `child_process`, `subprocess`, `os.system`);
   - credential and secret paths/names (`~/.ssh`, `~/.aws`, `.env`, browser cookies/login state, API key variables);
   - persistence/destructive operations (`schtasks`, registry Run keys, startup folders, `rm -rf`, `Remove-Item -Recurse`, `format`, `vssadmin`);
   - prompt-injection language in Markdown and hidden characters (zero-width/bidi Unicode, HTML comments, long base64 blocks).
5. **Manual review:** Pattern hits were read in context; scripts with subprocess/network/browser behavior were reviewed manually.
6. **Binary checks:** Binary files were inventoried; the unsigned `agent-browser` executable was identified and Defender-scanned.
7. **Defender:** Microsoft Defender custom scans were run on `~/.agents/skills`, `~/.config/opencode/skills`, `~/.gemini/config/skills`, the package audit folder, and the global npm package directory after install. No threats were detected (`No Defender threat detections recorded`).
8. **npm package audit:** Direct packages were packed to temp (`npm pack`), hashed, extracted and scanned with the same scanner; package lifecycle scripts were inspected.

**Limitations:** Static review and Defender scanning do not prove absence of every possible logic bug or future supply-chain change. Re-audit after any update or version bump. `agent-browser`'s native Windows binary is not digitally signed (official repo/package, source verified by npm integrity and Defender scan).

## Verdict Summary

**Result: PASS / PASS-WITH-NOTES for all installed skills. No malware, credential-stealing code, persistence, destructive commands or hidden prompt-injection payloads were found in the installed copies.** All pattern-scan hits were documentation examples, defensive guardrail text (e.g. skills that tell agents to ignore prompt injection), regex `.exec()` matches, or expected local browser tooling.

### Source commits and verdicts

| Source / skill(s) | Commit SHA | Verdict | Notes |
|---|---|---|---|
| `anthropics/skills` — `frontend-design`, `canvas-design`, `pptx` | `719bc4d770751e89b8937629f83a2f87bcdef070` | PASS-WITH-NOTES | Official Anthropic repo. `canvas-design` is Markdown + 54 font binaries/OFL licenses (no scripts). `pptx` has Python/Node scripts using subprocess to call LibreOffice `soffice` for conversions; no network/exfiltration logic found. |
| `emilkowalski/skills` — 18 skills incl. updated `prototype`, new `find-me-a-prompt`, `ui-research` | `68bb9f8d35d914dc699e2e2e0540ab88d80f3717` | PASS | Mostly Markdown/reference docs; no executable payloads in new skills. |
| `Leonxlnx/taste-skill` — `design-taste-frontend` (from `skills/taste-skill`), `taste-copywriting` | `033b4aa63209158a6a8dd90c8a20bc2e782efbca` | PASS-WITH-NOTES | Large skill set (3,531 files, ~117 MB): local headless Chrome checks, Wikimedia/Unsplash/font CDN fetches, local temp profiles. No credential access; `scripts/lib/serve.mjs` explicitly avoids `.env`/`.ssh` access. |
| `pbakaus/impeccable` — `impeccable` | `b6ac55db8e4d880695f2a5f03dc39e9facf0e839` | PASS-WITH-NOTES | Windows launcher downloads the engine binary from GitHub releases and verifies it with `certutil` against bundled `engine-checksums.txt` before use; supports Codex hooks. No credential exfiltration found. Review before enabling hooks. |
| `Nutlope/hallmark` — `hallmark` | `04977e15f3dfd6ee4b74c887dac3eb52665d6c92` | PASS-WITH-NOTES | Scripts run local Chrome headless / lint/install helpers; optional `imagegen.mjs` uses `TOGETHER_API_KEY` only if that environment variable is set (not set by us). No credential reads beyond that optional key. |
| `meta/astryx` — `astryx` | `882f9fff89feefc0618df823ced5761c0858d7a3` | PASS | Skill is Markdown only (plugin manifests included); it calls the separately audited `astryx` CLI. |
| `shadcn-ui/ui` — `shadcn`, `migrate-radix-to-base` | `8e277dbcc3cb2753c3f0354455338f68443e63f8` | PASS | Markdown/references plus a small `showcase-coverage.mjs` helper that reads local files only. Network access happens through the separately audited `shadcn` package/registry. |
| `DavidHDev/react-bits` — `react-bits` | `4c1952cc331503abf366deb89df63eaca81f74d3` | PASS | Markdown only; uses `https://reactbits.dev` registry through shadcn MCP/CLI. |
| `open-pencil/open-pencil` — `open-pencil` | `4678f908e64f95a6aed3ed9f3df87b2964251c89` | PASS | Markdown only; relies on separately audited `@open-pencil/cli` (app/MCP not installed). |
| `vercel-labs/agent-browser` — `agent-browser` | `e8d8cd2531f4b945c2d442b23cdadad7f80d3b80` | PASS-WITH-NOTES | Markdown only in the skill. CLI package reviewed separately; optional native Windows binary is unsigned. |
| Existing `graphify`, `modern-web-guidance`, Matt Pocock skills, and other local `.agents` skills | existing installed copies | PASS / PASS-WITH-NOTES | Scans and Defender clean. `graphify` mentions API keys only to say no key is needed; `modern-web-guidance` hits are documentation examples; Matt skills include one template `.sh` script and normal automations/instructions. See local audit JSON in temp for raw samples. |
| `ui-ux-pro-max` (already installed, excluded family) | existing installed copy | PASS (excluded) | Scans show test subprocess calls and docs only; installed copy remains untested/disabled by project policy. Its extra repo skills were not installed. |

### Companion npm package audit

| Package | Version | SHA-512 integrity (prefix) | Verdict | Notes |
|---|---|---|---|---|
| `@open-pencil/cli` | 0.19.0 | `sha512-2nOHwWRSjintQsojv3iDp5BW4/uQIC6WbN9fwk+QPx6Su/sVaamCDmBmGALSekfNP5kifmEM2wNW5X6f0npQRA==` | PASS | No install lifecycle scripts; pure JS/TS bundles; installed globally. |
| `@astryxdesign/cli` | 0.7.36 | `sha512-a/nUfbXvmn0bgv247JHEDBLs1mYfp9Rk2Gucd1NLhuSHJEQeqDnw0uif4IPb6AKLuzsgKvnPouTjCA1f74lCRA==` | PASS | No install lifecycle scripts; large template/asset bundle; installed globally. |
| `agent-browser` | 0.45.1 | `sha512-Uqhols+f/lDzeUCIfbqlAFuDg2i0BoPRLruFN+hoXJVsGENUVfB77Cgs0MI5WgtqIw3Jp+dWFqsgsI+MyaM/6Q==` | PASS-WITH-NOTES | `postinstall.js` can download native binary from `vercel-labs/agent-browser` GitHub release if the platform optional package is missing; npm 11 blocked the script by default. Optional Windows binary `agent-browser.exe` is unsigned; Defender clean; launcher worked (`agent-browser 0.45.1`). |
| `@agent-browser/cli-win32-x64-msvc` | 0.45.1 | `sha512-9sarQzsBXqY5RqMi1ub+8IdPe6vHQMH9WaLEr3LQt2hnddsIV81EKLtXkhriAH9NbA36OWk4kb7VgTu9zs2Ydw==` | PASS-WITH-NOTES | Platform binary package; unsigned `.exe`; Defender clean. |
| `shadcn` | 4.24.1 | `sha512-5IRU24q2tnvgbdSq8ETiubSkOUci+HmcnRSWrOa1e1pXeiFdSbYbHNMF6/6/lgJeX6EK5matRuWUSv2LwqIFcA==` | PASS | No install lifecycle scripts; MCP/CLI used through pinned `npx`; official registry network access expected. |
| `dembrandt` | 0.50.0 | `sha512-bI1AxotsRf/XcjJl009bJRlZmINVVuLwL6WO6v09x9nbUjRy4fAg8qPNQUfdUby89HvHoCrjaKW1pUFFPUIivg==` | PASS-WITH-NOTES | Local Playwright extraction; `new Function` only wraps internal extractor snippets; optional cloud `DEMBRANDT_KEY` not configured. Playwright Chromium headless shell was downloaded via `dembrandt install-browser` (~118 MB) into `%LOCALAPPDATA%\ms-playwright`. |

## MCPs Skipped Because They Need API Keys / Accounts

- **Figma Context MCP (`figma-developer-mcp`)** — requires `FIGMA_API_KEY`. Not installed/configured.
- **Excalidraw+ MCP** — requires Excalidraw+ OAuth or API key. Not installed/configured.
- **Penpot MCP** — requires a Penpot account/instance; not configured.
- **OpenPencil MCP** — no API key, but requires the optional OpenPencil desktop app running; not configured. The OpenPencil skill + CLI work without the app.

## Notes on OpenCode Visibility and Prototype Naming

- OpenCode ignores `disable-model-invocation: true` only when a skill is explicitly loaded by exact ID; upstream `ask-emil`, `learn-taste`, `pick-ui-library`, `find-me-a-prompt`, `prototype`, and `review-animations` carried that flag. They were given `metadata.opencode/autoinvoke: true` in `~/.agents/skills` so OpenCode advertises them while Codex/Antigravity ignore the metadata.
- The Matt Pocock `prototype` copy in `~/.config/opencode/skills` was renamed to `mattpocock-prototype` (frontmatter name updated) so Emil's upstream `prototype` is visible under its real ID. Both remain excluded from project routing by policy.
- Only SKILL.md frontmatter metadata/name and the directory name above were changed; skill instruction bodies were not altered.
