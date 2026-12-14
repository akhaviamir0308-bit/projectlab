# Changelog

## [0.7.0] — 2026-12-14

Documentation & v1 readiness.

### Added
- `docs/USER.md` — daily workflow guide
- `docs/V1_CHECKLIST.md` — criteria before tagging 1.0.0
- README rewritten for current stages, limits table, honesty table

### Changed
- `docs/PHASES.md` aligned with roadmap stages 0–4 + docs

## [0.6.1] — 2026-12-14

Stage 4.6 — bilingual product tour.

### Added
- First-run product tour (7 steps, fa/en)
- Persist “tour done” in localStorage
- Restart tour from dashboard sidebar

## [0.6.0] — 2026-12-14

Stage 4 — polish & scale (first wave).

### Added
- Dashboard search + status/kind filters
- Empty states with CTAs (no projects / no matches)
- Keyboard shortcuts help (`?` / Esc) — bilingual
- User-saved file templates (localStorage, max 20)
- Save current editor file as template; delete user templates

## [0.5.0] — 2026-12-14

Stage 3 — reliable preview (honesty first).

### Added
- Honesty banner + capability lists (supported / not supported)
- Multi-page HTML picker
- Inline local classic JS (like CSS); missing assets reported explicitly
- ES `type=module` scripts are **not** silently ignored — marked as skipped
- Richer runtime error bridge (file/line when available) + clear button
- Viewport width label + adjustable frame height
- Unit tests for `previewService`

### Product rule
Incomplete preview is allowed; misleading preview is not.

## [0.4.1] — 2026-12-14

Stage 2 — quality, tests, and publish flow.

### Added
- Kind-aware structural tests (static HTML title/viewport; React package.json, build script, entry, vite.config; backend awareness; README)
- Test checks carry related file \`paths\` for jump-to-problem
- Quality report exposes actionable \`issues\` (critical/warning + paths)
- Unified Publish readiness flow: tests → score → QA checklist → snapshot → export → guide → mark published
- QA checklist also available in Publish tab
- One-click pre-publish snapshot
- Mark-as-published blocked when quality is blocked
- Severity on test checks (critical / warning / info)

### Changed
- PublishView rebuilt around readiness steps
- Quality scoring treats \`hasPackageJson\` as critical for react-vite

## [0.4.0] — 2026-12-14

Stage 1 — editor as a daily tool.

### Added
- CodeMirror 6 syntax highlighting (html/css/js/ts/json/md) + theme sync
- Multi-tab editor with close + dirty mark
- Persist open tabs per project (localStorage by path)
- Find/Replace in file (Ctrl/Cmd+F / H)
- Project-wide content search with click-to-open
- File templates (blank, html, css, js, tsx)
- Rename path (file/folder + descendants)
- ZIP import report (accepted/rejected) + merge or replace mode

## [0.3.0] — 2026-12-14

Stage 0 — trust & engineering foundation.

### Added
- CI, auto-save, save status, storage banner
- Full project JSON export/import
- Auto snapshots (max 5)
- Limits usage bar