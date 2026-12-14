/**
 * ZIP import with size / count / extension limits.
 */
import JSZip from 'jszip'
import type { ProjectFile } from './types'
import { LIMITS } from './types'
import { normalizePath, isValidPath } from './pathValidation'
import { uid } from './uid'

export type ZipImportResult =
  | { ok: true; files: ProjectFile[] }
  | { ok: false; errorKey: string; detail?: string }

function allowedExtension(path: string): boolean {
  const lower = path.toLowerCase()
  return LIMITS.allowedExtensions.some(ext => lower.endsWith(ext))
}

export async function importZipFiles(file: File): Promise<ZipImportResult> {
  if (file.size > LIMITS.maxTotalBytes) {
    return { ok: false, errorKey: 'zipTooLarge', detail: String(file.size) }
  }

  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(file)
  } catch {
    return { ok: false, errorKey: 'zipInvalid' }
  }

  const now = new Date().toISOString()
  const imported: ProjectFile[] = []
  let totalBytes = 0

  const paths = Object.keys(zip.files)
  for (const rawPath of paths) {
    const entry = zip.files[rawPath]
    if (entry.dir) continue

    const path = normalizePath(rawPath)
    if (!path || !isValidPath(path)) continue
    if (!allowedExtension(path)) continue

    let content: string
    try {
      content = await entry.async('string')
    } catch {
      continue
    }

    const bytes = new TextEncoder().encode(content).length
    if (bytes > LIMITS.maxFileBytes) {
      return { ok: false, errorKey: 'zipFileTooLarge', detail: path }
    }
    totalBytes += bytes
    if (totalBytes > LIMITS.maxTotalBytes) {
      return { ok: false, errorKey: 'zipTooLarge' }
    }
    if (imported.length >= LIMITS.maxFiles) {
      return { ok: false, errorKey: 'zipTooManyFiles' }
    }

    imported.push({
      id: uid('file'),
      path,
      kind: 'file',
      content,
      updatedAt: now,
    })
  }

  if (imported.length === 0) {
    return { ok: false, errorKey: 'zipEmpty' }
  }

  // parent folders
  const folderSet = new Set<string>()
  for (const f of imported) {
    const segs = f.path.split('/')
    for (let i = 1; i < segs.length; i++) {
      folderSet.add(segs.slice(0, i).join('/'))
    }
  }
  const folders: ProjectFile[] = [...folderSet].map(p => ({
    id: uid('folder'),
    path: p,
    kind: 'folder' as const,
    updatedAt: now,
  }))

  return { ok: true, files: [...folders, ...imported] }
}

/** Merge imported files into existing list (imported wins on same path). */
export function mergeImportedFiles(
  existing: ProjectFile[],
  imported: ProjectFile[],
): ProjectFile[] {
  const map = new Map(existing.map(f => [f.path, f]))
  for (const f of imported) map.set(f.path, f)
  return [...map.values()].sort((a, b) => a.path.localeCompare(b.path))
}
