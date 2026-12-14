# ProjectLab — User guide

## 1. Create or import a project

1. **New project** — name, optional description, kind:
   - **Static** — HTML/CSS/JS sites
   - **React / Vite** — file shell + publish tips (preview is still static-honest)
   - **Needs backend** — same, with stronger “frontend-only host is not enough” notes
2. Or **Import project (JSON)** — full ProjectLab export (files, snapshots, QA, tests).

First visit shows a short **tour**. Restart anytime from the dashboard sidebar.

## 2. Files

- Create file/folder; pick a built-in or **My templates** entry.
- **Save as template** stores the current file content in the browser (max 20 templates).
- Import **ZIP** with merge or replace; rejected paths are listed.
- **Seed starter** / **control docs** for a quick skeleton.
- Limits meter shows file count and total size vs caps.
- Multi-tab editor, syntax highlighting, project-wide search.

Unsaved changes auto-save after a short delay; status appears in the top bar.

## 3. Preview

- Choose HTML page if you have several.
- Desktop / tablet / mobile widths; adjustable height.
- **Supported:** HTML entry, inline local CSS, inline classic JS, multi-page, runtime error list.
- **Not supported:** ES `type=module`, npm packages, server APIs, full React bundle, deploy parity.

Missing CSS/JS and skipped modules are reported under the frame — not hidden.

## 4. Versions & tests

- **Run tests** — structural checks (index, empty files, secrets, broken local links, kind-specific rules, …).
- Failed checks may show **file paths**.
- **Snapshots** — manual labels; auto snapshots are pruned; promote auto → manual when needed.

## 5. Publish flow

Recommended order on the Publish tab:

1. Run structural tests  
2. Read quality score and critical/warning issues  
3. Complete manual QA checklist  
4. Take a pre-publish snapshot  
5. Export **ZIP** (site files) and/or **full JSON** (project backup)  
6. Follow the host guide (GitHub Pages, Netlify, Vercel, …)  
7. **Mark as published** only when not blocked  

Publish is blocked on critical test failures or a very low score.

## 6. Trust & backup

- Data lives in **IndexedDB** in this browser.
- If storage fails, a banner offers retry + backup export; memory-only mode warns that data can vanish.
- Prefer periodic **full project export (JSON)** for anything important.

## 7. Language & theme

Top bar: switch **فا / EN** and light/dark. Preferences persist in `localStorage`.
