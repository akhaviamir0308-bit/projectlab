/**
 * ZIP export and full project JSON backup.
 */
import JSZip from 'jszip'
import type { Project, ProjectFile } from './types'
import { LIMITS } from './types'

/** Stable envelope for full-project export (used by import in stage 0.7). */
export const PROJECT_EXPORT_FORMAT = 'projectlab-project' as const
export const PROJECT_EXPORT_VERSION = 1 as const

export interface ProjectExportEnvelope {
  format: typeof PROJECT_EXPORT_FORMAT
  version: typeof PROJECT_EXPORT_VERSION
  exportedAt: string
  project: Project
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export async function buildProjectZip(files: ProjectFile[]): Promise<Blob> {
  const zip = new JSZip()
  const onlyFiles = files.filter(f => f.kind === 'file')
  if (onlyFiles.length > LIMITS.maxFiles) {
    throw new Error('Too many files')
  }
  let total = 0
  for (const f of onlyFiles) {
    const content = f.content || ''
    const bytes = new TextEncoder().encode(content).length
    if (bytes > LIMITS.maxFileBytes) {
      throw new Error(`File too large: ${f.path}`)
    }
    total += bytes
    if (total > LIMITS.maxTotalBytes) {
      throw new Error('Total size limit exceeded')
    }
    zip.file(f.path, content)
  }
  return zip.generateAsync({ type: 'blob' })
}

/** Legacy plain project JSON (kept for compatibility). */
export function buildBackupJson(project: Project): Blob {
  const json = JSON.stringify(project, null, 2)
  return new Blob([json], { type: 'application/json' })
}

/**
 * Full structured export: files, snapshots, QA, testReport, metadata.
 * Prefer this for backup / migration.
 */
export function buildFullProjectExport(project: Project): {
  blob: Blob
  filename: string
  envelope: ProjectExportEnvelope
} {
  const envelope: ProjectExportEnvelope = {
    format: PROJECT_EXPORT_FORMAT,
    version: PROJECT_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    project,
  }
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/json',
  })
  const stamp = envelope.exportedAt.slice(0, 10)
  const filename = `${safeFilename(project.name)}-full-${stamp}.json`
  return { blob, filename, envelope }
}

/** Download a full project export immediately. */
export function downloadFullProjectExport(project: Project): string {
  const { blob, filename } = buildFullProjectExport(project)
  downloadBlob(filename, blob)
  return filename
}

export function safeFilename(name: string): string {
  return name.replace(/[^\w\u0600-\u06FF\-]+/g, '_').slice(0, 40) || 'project'
}
