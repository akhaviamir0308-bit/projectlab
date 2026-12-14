# v1.0 readiness checklist

Target: stable core + user docs + honest limits — not cloud deploy or full React preview.

## Product criteria (from roadmap)

| # | Criterion | Status (0.7) |
|---|-----------|--------------|
| 1 | Work not lost in common scenarios (auto-save, snapshots, export) | Strong |
| 2 | New user to first preview in minutes (tour + seed) | Strong |
| 3 | Quality/tests change publish decision | Strong |
| 4 | UI usable on moderately large projects (≤200 files) | OK; virtualize optional |
| 5 | fa/en complete and equal | Strong for shipped surfaces |
| 6 | CI + versioning regular | Present (workflow + CHANGELOG) |
| 7 | Limits match UI and docs | **Synced in 0.7** |
| 8 | Honest about non-support | Strong (preview + publish) |

## Explicitly out of v1.0

- One-click real deploy integrations  
- Full React/Vite in-iframe runtime (esbuild-wasm path B)  
- Cloud sync / multi-device  
- File System Access API as primary store  

## Before tagging v1.0

- [ ] Run `npm test` + `npm run typecheck` + `npm run build` on a clean install  
- [ ] Smoke: create static project → seed → preview → tests → publish export  
- [ ] Smoke: import ZIP + full JSON round-trip  
- [ ] Smoke: fa/en toggle on tour, publish, preview honesty  
- [ ] Confirm LIMITS in `types.ts` still match README + USER.md  
- [ ] Freeze scope: no deploy/React-runtime scope creep  

When the boxes above are checked in your environment, bump to **1.0.0** and treat further work as post-v1 (stage 5 optional growth).
