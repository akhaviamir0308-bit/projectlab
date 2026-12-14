/**
 * ZIP import with size / count / extension limits and detailed report.
 */
import JSZip from 'jszip'
import type { ProjectFile } from './types'
import { LIMITS } from './types'
import { normalizePath, isValidPath } from './pathValidation'
import { uid } from './uid'

export type ZipRejectReason =
  | 'invalid_path'
  | 'forbidden_extension'
  | 'file_too_large'
  | 'too_many_files'
  | 'total_too_large'
  | 'read_error'

export interface ZipRejectedItem {
  path: string
  reason: ZipRejectReason
  detail?: string
}

export interface ZipImportReport {
  accepted: number
  rejected: ZipRejectedItem[]
}

export type ZipImportResult =
  | { ok: true; files: ProjectFile[]; report: ZipImportReport }
  | { ok: false; errorKey: string; detail?: string; report?: ZipImportReport }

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
  const rejected: ZipRejectedItem[] = []
  let totalBytes = 0

  const paths = Object.keys(zip.files)
  for (const rawPath of paths) {
    const entry = zip.files[rawPath]
    if (entry.dir) continue

    const path = normalizePath(rawPath)
    if (!path || !isValidPath(path)) {
      rejected.push({ path: rawPath || '(empty)', reason: 'invalid_path' })
      continue
    }
    if (!allowedExtension(path)) {
      rejected.push({ path, reason: 'forbidden_extension' })
      continue
    }

    let content: string
    try {
      content = await entry.async('string')
    } catch {
      rejected.push({ path, reason: 'read_error' })
      continue
    }

    const bytes = new TextEncoder().encode(content).length
    if (bytes > LIMITS.maxFileBytes) {
      rejected.push({ path, reason: 'file_too_large', detail: String(bytes) })
      continue
    }
    if (totalBytes + bytes > LIMITS.maxTotalBytes) {
      rejected.push({ path, reason: 'total_too_large' })
      continue
    }
    if (imported.length >= LIMITS.maxFiles) {
      rejected.push({ path, reason: 'too_many_files' })
      continue
    }

    totalBytes += bytes
    imported.push({
      id: uid('file'),
      path,
      kind: 'file',
      content,
      updatedAt: now,
    })
  }

  if (imported.length === 0) {
    return {
      ok: false,
      errorKey: 'zipEmpty',
      report: { accepted: 0, rejected },
    }
  }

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

  return {
    ok: true,
    files: [...folders, ...imported],
    report: { accepted: imported.length, rejected },
  }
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

/** Replace entire file tree with imported set. */
export function replaceWithImportedFiles(imported: ProjectFile[]): ProjectFile[] {
  return [...imported].sort((a, b) => a.path.localeCompare(b.path))
}

export function zipRejectReasonKey(reason: ZipRejectReason): string {
  switch (reason) {
    case 'invalid_path':
      return 'importRejectInvalidPath'
    case 'forbidden_extension':
      return 'importRejectExtension'
    case 'file_too_large':
      return 'importRejectFileTooLarge'
    case 'too_many_files':
      return 'importRejectTooManyFiles'
    case 'total_too_large':
      return 'importRejectTotalTooLarge'
    case 'read_error':
      return 'zipReadError'
    default:
      return 'importRejectStructure'
  }
}
