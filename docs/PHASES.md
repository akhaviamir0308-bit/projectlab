# ProjectLab — Phase completion

## Phase 0 — Contracts ✓
- Domain types in `core/types.ts`
- Path validation rules + unit tests
- Structural tests + quality scoring contracts
- ZIP limits (`LIMITS`)

## Phase 1 — Skeleton ✓
- Dashboard + Workspace shell
- 5 tabs
- IndexedDB CRUD (`projectStore` + `useProjects`)
- Language / theme persistence
- App is composition-only

## Phase 2 — Files ✓
- Tree + search
- Create file/folder with validation
- Editor + Ctrl/Cmd+S + unsaved marker
- Delete with confirm
- ZIP import with limits (`zipImport.ts`)
- Seed starter
- Project control log (`docs/spec.txt`, `decisions.txt`, `status.txt`)

## Phase 3 — Static preview ✓
- iframe `srcdoc` + `sandbox`
- Desktop / tablet / mobile viewports
- Inline local CSS
- Runtime error bridge via `postMessage`
- Empty entry fallback message

## Phase 4 — Versions ✓
- Snapshot create / restore / delete
- Structural test runner + translated results
- Unit tests for `projectTests`

## Phase 5 — Quality & publish ✓
- Quality score 0–100 + levels + critical list
- Publish guide by project kind (`publishGuide.ts`)
- Export ZIP + JSON backup
- Mark as published (status only)
- Unit tests for `qualityReport`

## Phase 6 — Polish ✓
- QA checklist with progress
- ZIP limits enforced on import and export
- Empty states on files/editor
- README + phase docs
- Modular feature folders

## Phase 7 — Optional (not in MVP)
- React preview with esbuild-wasm
- Syntax highlighting
- Multi-file tabs
- Real deploy integrations
