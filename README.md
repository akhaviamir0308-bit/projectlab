# ProjectLab v0.1

Lightweight project workbench for static HTML/CSS/JS sites.

**One sentence:** manage files, preview, take snapshots, run structural tests, see a quality score, and export ZIP — without real deploy.

## Stack

- React + Vite + TypeScript
- IndexedDB (`idb-keyval`)
- JSZip
- Bilingual UI (`fa` / `en`)

## Commands

```bash
npm install
npm run dev
npm run build
npm test
```

## Features (MVP complete)

1. **Files** — tree, editor, seed, ZIP import (limited), control docs  
2. **Preview** — static iframe + viewports + QA checklist  
3. **Versions** — structural tests + snapshots  
4. **Publish** — quality score + deploy guide + ZIP/Backup  
5. **Settings** — project metadata  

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

See `docs/PHASES.md` for phase checklist.

## Limits

- Max 200 files
- Max 500 KB per text file
- Max 10 MB total
- Allowed extensions: html, css, js, ts, tsx, json, md, txt, svg, …

React/esbuild preview is **out of MVP** (Phase 7).
