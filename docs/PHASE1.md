# Phase 1 — Skeleton (done)

## Acceptance criteria

- [x] Dashboard: project list + create (name, description, kind)
- [x] Workspace with 5 clickable tabs (files, preview, versions, publish, settings)
- [x] IndexedDB CRUD via `projectStore` + `useProjects`
- [x] Language + theme toggle with localStorage persistence
- [x] Business logic lives in `core/` and hooks — App is composition only

## Structure after Phase 1

```
src/
  App.tsx                 # composition only
  app/
    Dashboard.tsx
    Workspace.tsx
  features/
    files/FilesView.tsx
    preview/PreviewView.tsx
    versions/VersionsView.tsx
    publish/PublishView.tsx
    settings/SettingsView.tsx
  core/                   # pure domain
  shared/hooks/
    useProjects.ts
    usePreferences.ts
  i18n/
  ui/
  styles/
```

## Note

Feature views already include usable end-to-end behavior so the product works while the skeleton stays modular.
