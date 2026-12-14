# ProjectLab v0.7.0

Lightweight **in-browser** workbench for web project files: edit, preview, version, test structure, score quality, export — **without real deploy**.

**Product rule:** incomplete features are allowed; **misleading** behavior is not.

## Quick start

```bash
npm install
npm run dev
```

Open the app → first-run tour (or restart from the sidebar) → **New project** → seed or create `index.html` → **Preview**.

Bilingual UI: فارسی / English. Theme: dark / light.

## What it is / is not

| Is | Is not |
|----|--------|
| File tree + CodeMirror editor (multi-tab, find/replace) | Full cloud IDE |
| Static HTML preview (inline CSS/classic JS, multi-page) | Production host or CI deploy |
| Structural tests + quality score + publish checklist | Guarantee of production readiness |
| Snapshots (manual + auto) + ZIP/JSON export-import | Real React/Vite runtime in preview |
| Honest limits & capability banners | Silent failure on unsupported features |

React/Vite projects are supported as **file shells** + publish guidance. Preview does **not** run a full React bundle (by design).

## Features by stage

| Stage | Version | Focus |
|-------|---------|--------|
| 0 Trust | 0.3 | CI, auto-save, storage banner, full import/export, auto snapshots |
| 1 Editor | 0.4 | CodeMirror, multi-tab, search, templates, rename, ZIP merge/replace |
| 2 Quality | 0.4.1 | Kind-aware tests, actionable score, unified publish flow |
| 3 Preview | 0.5 | Honesty banner, multi-page, inline JS, runtime errors |
| 4 Polish | 0.6–0.6.1 | Dashboard filters, shortcuts, user templates, product tour |
| Docs | **0.7** | User guide, limits contract, v1 readiness checklist |

## Commands

```bash
npm install
npm run dev
npm run build
npm run typecheck
npm test
```

## Limits (must match UI)

Defined in `src/core/types.ts` → `LIMITS`:

| Limit | Value |
|-------|--------|
| Max files | **200** |
| Max per text file | **500 KB** |
| Max total text | **10 MB** |
| Allowed extensions | `.html` `.htm` `.css` `.js` `.mjs` `.cjs` `.ts` `.tsx` `.jsx` `.json` `.md` `.txt` `.svg` `.map` |

These appear in the Files limits meter and are enforced on create/import.

## Architecture

```
src/
  App.tsx              # composition only
  app/                 # Dashboard, Workspace
  features/            # files, preview, versions, publish, settings
  core/                # pure domain (tests, quality, preview, zip, …)
  shared/hooks/
  i18n/                # fa source of keys; en mirrors
  ui/
  styles/
```

## Docs

- [User guide](docs/USER.md) — daily workflow
- [Stage notes](docs/STAGE4.md) — polish status
- [v1 readiness checklist](docs/V1_CHECKLIST.md)
- [Changelog](CHANGELOG.md)

## Keyboard

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd+S` | Save file |
| `Ctrl/Cmd+F` / `H` | Find / replace in editor |
| `?` | Shortcuts help |
| `Esc` | Close dialogs / tour step actions via UI |

## License / scope

Personal / team offline-friendly tool. No account, no server deploy from the app itself.
