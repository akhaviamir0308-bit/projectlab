/**
 * Structural / static project tests — pure.
 * Not a browser E2E suite.
 * Stage 2: richer, kind-aware checks with actionable paths.
 */
import type { Project, ProjectFile, TestCheck, TestReport } from './types'

function listFileEntries(files: ProjectFile[]): ProjectFile[] {
  return files.filter(f => f.kind === 'file')
}

/** Collect relative href/src references from HTML that look like local files */
function findLocalRefs(html: string): string[] {
  const refs: string[] = []
  const re = /(?:href|src)\s*=\s*["']([^"']+)["']/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html)) !== null) {
    const ref = m[1].trim()
    if (!ref) continue
    if (/^(https?:|data:|mailto:|tel:|#|\/\/)/i.test(ref)) continue
    const clean = ref.replace(/[?#].*$/, '')
    if (clean) refs.push(clean)
  }
  return refs
}

function resolveRef(fromPath: string, ref: string): string {
  const baseDir = fromPath.includes('/')
    ? fromPath.split('/').slice(0, -1).join('/')
    : ''
  const parts = (baseDir ? baseDir + '/' + ref : ref).split('/')
  const stack: string[] = []
  for (const p of parts) {
    if (p === '' || p === '.') continue
    if (p === '..') {
      stack.pop()
      continue
    }
    stack.push(p)
  }
  return stack.join('/')
}

function isAssetRef(ref: string): boolean {
  return /\.(png|jpe?g|gif|webp|avif|ico|svg|woff2?|ttf|otf|mp4|webm|mp3|pdf)$/i.test(ref)
}

function hasTitle(html: string): boolean {
  return /<title[^>]*>\s*[^<]+\s*<\/title>/i.test(html)
}

function hasViewport(html: string): boolean {
  return /<meta[^>]+name\s*=\s*["']viewport["']/i.test(html)
}

function parseJsonSafe(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export function runProjectTests(project: Project): TestReport {
  const files = listFileEntries(project.files)
  const checks: TestCheck[] = []
  const pathSet = new Set(files.map(f => f.path))
  const kind = project.kind

  // ─── Universal checks ───────────────────────────────────────────

  const indexFiles = files.filter(
    f => f.path === 'index.html' || f.path.endsWith('/index.html'),
  )
  const hasIndex = indexFiles.length > 0
  const indexOk = hasIndex || kind === 'react-vite'
  checks.push({
    id: 'hasIndex',
    labelKey: 'tc_hasIndex',
    ok: indexOk,
    detail: indexOk ? 'tc_hasIndex_ok' : 'tc_hasIndex_fail',
    paths: hasIndex ? indexFiles.map(f => f.path) : [],
    severity: 'critical',
  })

  const emptyFiles = files.filter(f => !(f.content || '').trim())
  checks.push({
    id: 'notEmpty',
    labelKey: 'tc_notEmpty',
    ok: emptyFiles.length === 0,
    detail: emptyFiles.length === 0 ? 'tc_notEmpty_ok' : 'tc_notEmpty_fail',
    paths: emptyFiles.map(f => f.path).slice(0, 12),
    severity: 'critical',
  })

  const cssFiles = files.filter(f => f.path.endsWith('.css'))
  const hasCss = cssFiles.length > 0
  const cssOk = hasCss || kind === 'react-vite'
  checks.push({
    id: 'hasCss',
    labelKey: 'tc_hasCss',
    ok: cssOk,
    detail: cssOk ? 'tc_hasCss_ok' : 'tc_hasCss_fail',
    paths: cssFiles.map(f => f.path).slice(0, 8),
    severity: 'warning',
  })

  const htmlFiles = files.filter(f => f.path.endsWith('.html') || f.path.endsWith('.htm'))
  const broken: string[] = []
  const brokenFrom: string[] = []
  for (const page of htmlFiles) {
    const refs = findLocalRefs(page.content || '')
    for (const ref of refs) {
      if (isAssetRef(ref)) continue
      const resolved = resolveRef(page.path, ref)
      if (!pathSet.has(resolved)) {
        broken.push(resolved)
        brokenFrom.push(page.path)
      }
    }
  }
  const uniqueBroken = [...new Set(broken)].slice(0, 8)
  const uniqueBrokenFrom = [...new Set(brokenFrom)].slice(0, 8)
  checks.push({
    id: 'brokenRefs',
    labelKey: 'tc_brokenRefs',
    ok: uniqueBroken.length === 0,
    detail: uniqueBroken.length === 0 ? 'tc_brokenRefs_ok' : uniqueBroken.join(', '),
    paths: uniqueBrokenFrom,
    severity: 'warning',
  })

  checks.push({
    id: 'fileCount',
    labelKey: 'tc_fileCount',
    ok: files.length > 0,
    detail: String(files.length),
    severity: 'info',
  })

  const secretRe = /(?:api[_-]?key|secret|password|BEGIN PRIVATE KEY)\s*[:=]/i
  const secretFiles = files.filter(f => secretRe.test(f.content || ''))
  checks.push({
    id: 'noSecrets',
    labelKey: 'tc_noSecrets',
    ok: secretFiles.length === 0,
    detail: secretFiles.length === 0 ? 'tc_noSecrets_ok' : 'tc_noSecrets_fail',
    paths: secretFiles.map(f => f.path).slice(0, 8),
    severity: 'critical',
  })

  const snaps = project.snapshots?.length || 0
  checks.push({
    id: 'hasSnapshot',
    labelKey: 'tc_hasSnapshot',
    ok: snaps > 0,
    detail: snaps > 0 ? `tc_snap_ok:${snaps}` : 'tc_snap_missing',
    severity: 'warning',
  })

  // ─── Static / HTML quality ───────────────────────────────────────

  if (kind === 'static' || htmlFiles.length > 0) {
    const pagesWithoutTitle = htmlFiles.filter(f => !hasTitle(f.content || ''))
    checks.push({
      id: 'hasTitle',
      labelKey: 'tc_hasTitle',
      ok: htmlFiles.length === 0 || pagesWithoutTitle.length === 0,
      detail:
        htmlFiles.length === 0
          ? 'tc_hasTitle_skip'
          : pagesWithoutTitle.length === 0
            ? 'tc_hasTitle_ok'
            : 'tc_hasTitle_fail',
      paths: pagesWithoutTitle.map(f => f.path).slice(0, 8),
      severity: 'warning',
    })

    const pagesWithoutVp = htmlFiles.filter(f => !hasViewport(f.content || ''))
    checks.push({
      id: 'hasViewport',
      labelKey: 'tc_hasViewport',
      ok: htmlFiles.length === 0 || pagesWithoutVp.length === 0,
      detail:
        htmlFiles.length === 0
          ? 'tc_hasViewport_skip'
          : pagesWithoutVp.length === 0
            ? 'tc_hasViewport_ok'
            : 'tc_hasViewport_fail',
      paths: pagesWithoutVp.map(f => f.path).slice(0, 8),
      severity: 'warning',
    })
  }

  // ─── React / Vite specific ───────────────────────────────────────

  if (kind === 'react-vite') {
    const pkg = files.find(f => f.path === 'package.json')
    const pkgOk = Boolean(pkg && (pkg.content || '').trim())
    checks.push({
      id: 'hasPackageJson',
      labelKey: 'tc_hasPackageJson',
      ok: pkgOk,
      detail: pkgOk ? 'tc_hasPackageJson_ok' : 'tc_hasPackageJson_fail',
      paths: pkgOk && pkg ? [pkg.path] : [],
      severity: 'critical',
    })

    let hasBuildScript = false
    if (pkg?.content) {
      const parsed = parseJsonSafe(pkg.content) as { scripts?: Record<string, string> } | null
      hasBuildScript = Boolean(parsed?.scripts?.build || parsed?.scripts?.['build:prod'])
    }
    checks.push({
      id: 'hasBuildScript',
      labelKey: 'tc_hasBuildScript',
      ok: hasBuildScript,
      detail: hasBuildScript ? 'tc_hasBuildScript_ok' : 'tc_hasBuildScript_fail',
      paths: pkg ? [pkg.path] : [],
      severity: 'warning',
    })

    const entryCandidates = [
      'src/main.tsx',
      'src/main.jsx',
      'src/main.ts',
      'src/main.js',
      'src/index.tsx',
      'src/index.jsx',
      'src/App.tsx',
      'src/App.jsx',
    ]
    const foundEntry = entryCandidates.find(p => pathSet.has(p))
    checks.push({
      id: 'hasReactEntry',
      labelKey: 'tc_hasReactEntry',
      ok: Boolean(foundEntry),
      detail: foundEntry ? 'tc_hasReactEntry_ok' : 'tc_hasReactEntry_fail',
      paths: foundEntry ? [foundEntry] : [],
      severity: 'warning',
    })

    const hasViteConfig = files.some(
      f =>
        f.path === 'vite.config.ts' ||
        f.path === 'vite.config.js' ||
        f.path === 'vite.config.mjs',
    )
    checks.push({
      id: 'hasViteConfig',
      labelKey: 'tc_hasViteConfig',
      ok: hasViteConfig,
      detail: hasViteConfig ? 'tc_hasViteConfig_ok' : 'tc_hasViteConfig_fail',
      paths: hasViteConfig
        ? files
            .filter(f => /^vite\.config\.(ts|js|mjs)$/.test(f.path))
            .map(f => f.path)
        : [],
      severity: 'info',
    })
  }

  if (kind === 'needs-backend') {
    checks.push({
      id: 'backendAware',
      labelKey: 'tc_backendAware',
      ok: true,
      detail: 'tc_backendAware_ok',
      severity: 'info',
    })
  }

  const hasReadme = files.some(f => /^readme(\.md|\.txt)?$/i.test(f.path.split('/').pop() || ''))
  checks.push({
    id: 'hasReadme',
    labelKey: 'tc_hasReadme',
    ok: hasReadme,
    detail: hasReadme ? 'tc_hasReadme_ok' : 'tc_hasReadme_fail',
    paths: hasReadme
      ? files
          .filter(f => /^readme(\.md|\.txt)?$/i.test(f.path.split('/').pop() || ''))
          .map(f => f.path)
          .slice(0, 3)
      : [],
    severity: 'info',
  })

  return { checks, ranAt: new Date().toISOString() }
}
