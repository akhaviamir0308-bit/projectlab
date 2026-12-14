/**
 * Project-wide text search — pure.
 */
import type { ProjectFile } from './types'
import { LIMITS } from './types'

export interface SearchHit {
  fileId: string
  path: string
  line: number
  column: number
  preview: string
}

export interface SearchOptions {
  /** Max hits to return (default 100) */
  maxHits?: number
  /** Case-sensitive (default false) */
  caseSensitive?: boolean
}

/**
 * Search all text files for a query string.
 * Skips folders and empty query. Respects maxHits.
 */
export function searchProjectFiles(
  files: ProjectFile[],
  query: string,
  options: SearchOptions = {},
): SearchHit[] {
  const q = query.trim()
  if (!q) return []

  const maxHits = options.maxHits ?? 100
  const caseSensitive = options.caseSensitive ?? false
  const needle = caseSensitive ? q : q.toLowerCase()
  const hits: SearchHit[] = []

  const textFiles = files.filter(f => f.kind === 'file')
  for (const f of textFiles) {
    const content = f.content || ''
    if (content.length > LIMITS.maxFileBytes) continue

    const lines = content.split(/\r?\n/)
    for (let i = 0; i < lines.length; i++) {
      const lineText = lines[i]
      const hay = caseSensitive ? lineText : lineText.toLowerCase()
      let from = 0
      while (from <= hay.length) {
        const idx = hay.indexOf(needle, from)
        if (idx === -1) break
        const preview =
          lineText.length > 120
            ? lineText.slice(0, 117) + '…'
            : lineText
        hits.push({
          fileId: f.id,
          path: f.path,
          line: i + 1,
          column: idx + 1,
          preview: preview.trimEnd(),
        })
        if (hits.length >= maxHits) return hits
        from = idx + Math.max(needle.length, 1)
      }
    }
  }

  return hits
}
