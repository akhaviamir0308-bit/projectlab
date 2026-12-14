/**
 * Structural / static project tests — pure.
 * Not a browser E2E suite.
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
    // strip query/hash
    const clean = ref.replace(/[?#].*$/, '')
    if (clean) refs.push(clean)
  }
  return refs
}

function resolveRef(fromPath: string, ref: string): string {
  // simple relative resolve from the directory of fromPath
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

export function runProjectTests(project: Project): TestReport {
  const files = listFileEntries(project.files)
  const checks: TestCheck[] = []
  const pathSet = new Set(files.map(f => f.path))

  // hasIndex
  const hasIndex = files.some(
    f => f.path === 'index.html' || f.path.endsWith('/index.html'),
  )
  checks.push({
    id: 'hasIndex',
    labelKey: 'tc_hasIndex',
    ok: hasIndex || project.kind === 'react-vite',
    detail: hasIndex || project.kind === 'react-vite' ? 'tc_hasIndex_ok' : 'tc_hasIndex_fail',
  })

  // notEmpty
  const emptyFiles = files.filter(f => !(f.content || '').trim())
  checks.push({
    id: 'notEmpty',
    labelKey: 'tc_notEmpty',
    ok: emptyFiles.length === 0,
    detail: emptyFiles.length === 0 ? 'tc_notEmpty_ok' : 'tc_notEmpty_fail',
  })

  // hasCss
  const hasCss = files.some(f => f.path.endsWith('.css'))
  checks.push({
    id: 'hasCss',
    labelKey: 'tc_hasCss',
    ok: hasCss || project.kind === 'react-vite',
    detail: hasCss || project.kind === 'react-vite' ? 'tc_hasCss_ok' : 'tc_hasCss_fail',
  })

  // brokenRefs (only for HTML pages we can parse)
  const htmlFiles = files.filter(f => f.path.endsWith('.html') || f.path.endsWith('.htm'))
  const broken: string[] = []
  for (const page of htmlFiles) {
    const refs = findLocalRefs(page.content || '')
    for (const ref of refs) {
      if (isAssetRef(ref)) continue // assets optional in MVP
      const resolved = resolveRef(page.path, ref)
      if (!pathSet.has(resolved)) broken.push(resolved)
    }
  }
  const uniqueBroken = [...new Set(broken)].slice(0, 8)
  checks.push({
    id: 'brokenRefs',
    labelKey: 'tc_brokenRefs',
    ok: uniqueBroken.length === 0,
    detail: uniqueBroken.length === 0 ? 'tc_brokenRefs_ok' : uniqueBroken.join(', '),
  })

  // fileCount
  checks.push({
    id: 'fileCount',
    labelKey: 'tc_fileCount',
    ok: files.length > 0,
    detail: String(files.length),
  })

  // noSecrets
  const secretRe = /(?:api[_-]?key|secret|password|BEGIN PRIVATE KEY)\s*[:=]/i
  const secretHit = files.some(f => secretRe.test(f.content || ''))
  checks.push({
    id: 'noSecrets',
    labelKey: 'tc_noSecrets',
    ok: !secretHit,
    detail: secretHit ? 'tc_noSecrets_fail' : 'tc_noSecrets_ok',
  })

  // hasSnapshot
  const snaps = project.snapshots?.length || 0
  checks.push({
    id: 'hasSnapshot',
    labelKey: 'tc_hasSnapshot',
    ok: snaps > 0,
    detail: snaps > 0 ? `tc_snap_ok:${snaps}` : 'tc_snap_missing',
  })

  return { checks, ranAt: new Date().toISOString() }
}
