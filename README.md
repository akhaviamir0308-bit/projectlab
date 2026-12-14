# ProjectLab v0.6.0

Lightweight project workbench for static HTML/CSS/JS sites (and React/Vite project shells).

**One sentence:** manage files, preview, take snapshots, run structural tests, see a quality score, and export ZIP/JSON — without real deploy.

## Stack

- React + Vite + TypeScript
- IndexedDB (`idb-keyval`) with in-memory fallback
- JSZip
- Bilingual UI (`fa` / `en`)

## Commands

```bash
npm install
npm run dev
npm run build
npm run typecheck
npm test
```

## Features (v0.3)

1. **Files** — tree, editor, auto-save, ZIP import, seed, control docs, limits meter  
2. **Preview** — static iframe + viewports + QA checklist  
3. **Versions** — structural tests + manual & auto snapshots  
4. **Publish** — quality score + deploy guide + ZIP + full JSON export  
5. **Settings** — project metadata + full export  
6. **Trust** — storage error banner, backup/retry, full import with report  

## Architecture

```
src/
  App.tsx                 # composition
  app/                    # Dashboard, Workspace
  features/               # tab views
  core/                   # pure domain logic
  shared/hooks/
  i18n/
  ui/
  styles/
```

See `docs/PHASES.md` and `CHANGELOG.md`.

## Limits

- Max 200 files
- Max 500 KB per text file
- Max 10 MB total
- Allowed extensions: html, css, js, ts, tsx, json, md, txt, svg, …

React/esbuild live preview remains out of MVP (later phase).
