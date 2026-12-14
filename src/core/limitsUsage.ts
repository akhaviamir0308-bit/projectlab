/**
 * Compute project usage against LIMITS — pure.
 */
import type { ProjectFile } from './types'
import { LIMITS } from './types'

export interface LimitsUsage {
  fileCount: number
  maxFiles: number
  totalBytes: number
  maxTotalBytes: number
  fileRatio: number
  sizeRatio: number
  nearFileLimit: boolean
  nearSizeLimit: boolean
  atFileLimit: boolean
  atSizeLimit: boolean
}

function fileBytes(f: ProjectFile): number {
  if (f.kind !== 'file') return 0
  return new TextEncoder().encode(f.content || '').length
}

export function computeLimitsUsage(files: ProjectFile[]): LimitsUsage {
  const onlyFiles = files.filter(f => f.kind === 'file')
  const fileCount = onlyFiles.length
  let totalBytes = 0
  for (const f of onlyFiles) totalBytes += fileBytes(f)

  const fileRatio = fileCount / LIMITS.maxFiles
  const sizeRatio = totalBytes / LIMITS.maxTotalBytes

  return {
    fileCount,
    maxFiles: LIMITS.maxFiles,
    totalBytes,
    maxTotalBytes: LIMITS.maxTotalBytes,
    fileRatio,
    sizeRatio,
    nearFileLimit: fileRatio >= 0.8,
    nearSizeLimit: sizeRatio >= 0.8,
    atFileLimit: fileCount >= LIMITS.maxFiles,
    atSizeLimit: totalBytes >= LIMITS.maxTotalBytes,
  }
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

/** True if adding this content would exceed limits. */
export function wouldExceedLimits(
  files: ProjectFile[],
  extraPath: string,
  extraContent: string,
): 'too_many_files' | 'file_too_large' | 'total_too_large' | null {
  const onlyFiles = files.filter(f => f.kind === 'file')
  const exists = onlyFiles.some(f => f.path === extraPath)
  const nextCount = exists ? onlyFiles.length : onlyFiles.length + 1
  if (nextCount > LIMITS.maxFiles) return 'too_many_files'

  const bytes = new TextEncoder().encode(extraContent).length
  if (bytes > LIMITS.maxFileBytes) return 'file_too_large'

  let total = 0
  for (const f of onlyFiles) {
    if (f.path === extraPath) continue
    total += fileBytes(f)
  }
  total += bytes
  if (total > LIMITS.maxTotalBytes) return 'total_too_large'
  return null
}
