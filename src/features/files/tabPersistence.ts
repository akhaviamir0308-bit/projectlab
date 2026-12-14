/**
 * Persist open editor tabs per project (by file path) in localStorage.
 */
const PREFIX = 'pl.tabs.'

function lsGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function lsSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* ignore quota */
  }
}

export function loadOpenTabPaths(projectId: string): string[] {
  const raw = lsGet(PREFIX + projectId)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x): x is string => typeof x === 'string')
  } catch {
    return []
  }
}

export function saveOpenTabPaths(projectId: string, paths: string[]) {
  lsSet(PREFIX + projectId, JSON.stringify(paths))
}
