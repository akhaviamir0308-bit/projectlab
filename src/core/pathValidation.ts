/**
 * Path validation & normalization — pure functions.
 * No filesystem access; operates only on strings and ProjectFile lists.
 */
import type { ProjectFile } from './types'

const FORBIDDEN_CHARS = /[<>:"|?*\x00-\x1f]/
const CONTROL_OR_DOT = /^\.+$/

/**
 * Normalize a user-supplied path:
 * - trim whitespace
 * - convert backslashes to forward slashes
 * - collapse repeated slashes
 * - strip leading and trailing slashes
 * - reject empty result after normalize
 */
export function normalizePath(raw: string): string {
  if (typeof raw !== 'string') return ''
  let p = raw.trim().replace(/\\/g, '/')
  // collapse multiple slashes
  p = p.replace(/\/+/g, '/')
  // strip leading/trailing slashes
  p = p.replace(/^\/+|\/+$/g, '')
  return p
}

/**
 * Structural validity (no knowledge of existing files).
 */
export function isValidPath(path: string): boolean {
  if (!path || path.length === 0) return false
  if (path.includes('..')) return false
  // absolute-like
  if (path.startsWith('/') || /^[a-zA-Z]:/.test(path)) return false
  if (FORBIDDEN_CHARS.test(path)) return false
  if (path.endsWith('/')) return false

  const segments = path.split('/')
  if (segments.some(s => s === '' || CONTROL_OR_DOT.test(s))) return false
  return true
}

export type PathErrorKey =
  | 'invalidPath'
  | 'pathExists'
  | 'pathConflict'
  | 'emptyName'

export type PathCheckResult =
  | { ok: true }
  | { ok: false; errorKey: PathErrorKey }

/**
 * Can we create a file or folder at `path` given the current file list?
 */
export function canCreatePath(
  path: string,
  kind: 'file' | 'folder',
  existing: ProjectFile[],
): PathCheckResult {
  const normalized = normalizePath(path)
  if (!normalized) return { ok: false, errorKey: 'emptyName' }
  if (!isValidPath(normalized)) return { ok: false, errorKey: 'invalidPath' }

  // exact path already exists
  if (existing.some(f => f.path === normalized)) {
    return { ok: false, errorKey: 'pathExists' }
  }

  const segments = normalized.split('/')
  // any parent segment must not be an existing file
  for (let i = 1; i < segments.length; i++) {
    const parent = segments.slice(0, i).join('/')
    if (existing.some(f => f.path === parent && f.kind === 'file')) {
      return { ok: false, errorKey: 'pathConflict' }
    }
  }

  // if creating a file, nothing should already live under this path as children
  if (kind === 'file') {
    if (existing.some(f => f.path.startsWith(normalized + '/'))) {
      return { ok: false, errorKey: 'pathConflict' }
    }
  }

  // if creating a folder, an existing file with same path is already covered;
  // also reject if a file exists deeper that would make this a file-prefix (covered above)
  return { ok: true }
}

/**
 * Resolve a bare name under current folder context.
 * e.g. currentFolder="src", name="app.js" → "src/app.js"
 */
export function resolveUnderFolder(name: string, currentFolder: string): string {
  const n = normalizePath(name)
  if (!n) return ''
  if (n.includes('/')) return n // already a path
  const folder = normalizePath(currentFolder)
  return folder ? `${folder}/${n}` : n
}

/**
 * Rename a path (file or folder). For folders, rewrites all descendant paths.
 * Returns null if invalid / conflict.
 */
export function renamePathInFiles(
  files: import('./types').ProjectFile[],
  fromPath: string,
  toPathRaw: string,
): import('./types').ProjectFile[] | null {
  const from = normalizePath(fromPath)
  const to = normalizePath(toPathRaw)
  if (!from || !to || !isValidPath(to)) return null
  if (from === to) return files
  if (files.some(f => f.path === to)) return null
  // prevent moving into own descendant
  if (to.startsWith(from + '/')) return null

  const now = new Date().toISOString()
  return files
    .map(f => {
      if (f.path === from) {
        return { ...f, path: to, updatedAt: now }
      }
      if (f.path.startsWith(from + '/')) {
        return {
          ...f,
          path: to + f.path.slice(from.length),
          updatedAt: now,
        }
      }
      return f
    })
    .sort((a, b) => a.path.localeCompare(b.path))
}
