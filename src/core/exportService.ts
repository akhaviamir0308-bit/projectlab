/**
 * ZIP export and JSON backup.
 */
import JSZip from 'jszip'
import type { Project, ProjectFile } from './types'
import { LIMITS } from './types'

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

export function buildBackupJson(project: Project): Blob {
  const json = JSON.stringify(project, null, 2)
  return new Blob([json], { type: 'application/json' })
}

export function safeFilename(name: string): string {
  return name.replace(/[^\w\u0600-\u06FF\-]+/g, '_').slice(0, 40) || 'project'
}
