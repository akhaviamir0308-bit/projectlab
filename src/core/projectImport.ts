/**
 * Full project JSON import with structured report.
 * Accepts:
 *  - envelope from buildFullProjectExport (format: projectlab-project)
 *  - legacy plain Project JSON
 */
import type {
  Project,
  ProjectFile,
  ProjectKind,
  ProjectStage,
  ProjectStatus,
  Snapshot,
  TestReport,
} from './types'
import { LIMITS } from './types'
import { normalizePath, isValidPath } from './pathValidation'
import { uid } from './uid'
import {
  PROJECT_EXPORT_FORMAT,
  type ProjectExportEnvelope,
} from './exportService'

export type ImportRejectReason =
  | 'invalid_json'
  | 'invalid_structure'
  | 'invalid_path'
  | 'forbidden_extension'
  | 'file_too_large'
  | 'too_many_files'
  | 'total_too_large'
  | 'empty_content'

export interface ImportRejectedItem {
  path?: string
  reason: ImportRejectReason
  detail?: string
}

export interface ProjectImportReport {
  acceptedFiles: number
  rejected: ImportRejectedItem[]
  warnings: string[]
  source: 'envelope' | 'legacy'
}

export type ProjectImportResult =
  | {
      ok: true
      project: Project
      report: ProjectImportReport
    }
  | {
      ok: false
      errorKey: string
      detail?: string
      report?: ProjectImportReport
    }

const KINDS: ProjectKind[] = ['static', 'react-vite', 'needs-backend']
const STAGES: ProjectStage[] = [
  'discovery',
  'planning',
  'design',
  'development',
  'testing',
  'published',
]
const STATUSES: ProjectStatus[] = ['active', 'archived', 'completed']

function allowedExtension(path: string): boolean {
  const lower = path.toLowerCase()
  return LIMITS.allowedExtensions.some(ext => lower.endsWith(ext))
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}

function sanitizeFile(
  raw: unknown,
  now: string,
): { file?: ProjectFile; reject?: ImportRejectedItem } {
  if (!isObject(raw)) {
    return { reject: { reason: 'invalid_structure', detail: 'file entry' } }
  }
  const kind = raw.kind === 'folder' ? 'folder' : 'file'
  const path = normalizePath(asString(raw.path))
  if (!path || !isValidPath(path)) {
    return {
      reject: {
        path: asString(raw.path) || undefined,
        reason: 'invalid_path',
      },
    }
  }
  if (kind === 'file' && !allowedExtension(path)) {
    return { reject: { path, reason: 'forbidden_extension' } }
  }
  let content: string | undefined
  if (kind === 'file') {
    content = asString(raw.content)
    const bytes = new TextEncoder().encode(content).length
    if (bytes > LIMITS.maxFileBytes) {
      return {
        reject: {
          path,
          reason: 'file_too_large',
          detail: String(bytes),
        },
      }
    }
  }
  return {
    file: {
      id: uid('file'),
      path,
      kind,
      content: kind === 'file' ? content : undefined,
      updatedAt: asString(raw.updatedAt) || now,
    },
  }
}

function sanitizeSnapshot(raw: unknown, now: string): Snapshot | null {
  if (!isObject(raw)) return null
  const label = asString(raw.label) || 'Snapshot'
  const note = asString(raw.note)
  const stage = STAGES.includes(raw.stage as ProjectStage)
    ? (raw.stage as ProjectStage)
    : 'development'
  const filesRaw = Array.isArray(raw.files) ? raw.files : []
  const files: ProjectFile[] = []
  for (const f of filesRaw) {
    const { file } = sanitizeFile(f, now)
    if (file) files.push(file)
  }
  return {
    id: uid('snap'),
    label,
    note,
    stage,
    files,
    createdAt: asString(raw.createdAt) || now,
  }
}

function extractProjectPayload(data: unknown): {
  projectRaw: Record<string, unknown>
  source: 'envelope' | 'legacy'
} | null {
  if (!isObject(data)) return null

  // Envelope from buildFullProjectExport
  if (
    data.format === PROJECT_EXPORT_FORMAT &&
    isObject(data.project)
  ) {
    return { projectRaw: data.project, source: 'envelope' }
  }

  // Legacy: plain Project-like object
  if (
    typeof data.name === 'string' ||
    Array.isArray(data.files)
  ) {
    return { projectRaw: data, source: 'legacy' }
  }

  return null
}

/**
 * Parse a JSON File (or text) into a Project with a detailed report.
 * Always assigns a new project id (import as new project / replace-by-create).
 */
export async function importProjectJson(file: File): Promise<ProjectImportResult> {
  let text: string
  try {
    text = await file.text()
  } catch {
    return { ok: false, errorKey: 'importReadFailed' }
  }

  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, errorKey: 'importInvalidJson' }
  }

  const extracted = extractProjectPayload(data)
  if (!extracted) {
    return { ok: false, errorKey: 'importInvalidStructure' }
  }

  const { projectRaw, source } = extracted
  const now = new Date().toISOString()
  const rejected: ImportRejectedItem[] = []
  const warnings: string[] = []

  const filesRaw = Array.isArray(projectRaw.files) ? projectRaw.files : []
  const files: ProjectFile[] = []
  let totalBytes = 0

  for (const raw of filesRaw) {
    if (files.filter(f => f.kind === 'file').length >= LIMITS.maxFiles) {
      rejected.push({
        path: isObject(raw) ? asString(raw.path) : undefined,
        reason: 'too_many_files',
      })
      continue
    }
    const { file, reject } = sanitizeFile(raw, now)
    if (reject) {
      rejected.push(reject)
      continue
    }
    if (!file) continue
    if (file.kind === 'file') {
      const bytes = new TextEncoder().encode(file.content || '').length
      if (totalBytes + bytes > LIMITS.maxTotalBytes) {
        rejected.push({
          path: file.path,
          reason: 'total_too_large',
          detail: String(totalBytes + bytes),
        })
        continue
      }
      totalBytes += bytes
    }
    files.push(file)
  }

  // Ensure parent folders exist for accepted files
  const folderSet = new Set(files.filter(f => f.kind === 'folder').map(f => f.path))
  for (const f of files.filter(x => x.kind === 'file')) {
    const segs = f.path.split('/')
    for (let i = 1; i < segs.length; i++) {
      const folderPath = segs.slice(0, i).join('/')
      if (!folderSet.has(folderPath)) {
        folderSet.add(folderPath)
        files.push({
          id: uid('folder'),
          path: folderPath,
          kind: 'folder',
          updatedAt: now,
        })
      }
    }
  }

  files.sort((a, b) => a.path.localeCompare(b.path))

  const snapshotsRaw = Array.isArray(projectRaw.snapshots) ? projectRaw.snapshots : []
  const snapshots: Snapshot[] = []
  for (const s of snapshotsRaw) {
    const snap = sanitizeSnapshot(s, now)
    if (snap) snapshots.push(snap)
  }

  const qaRaw = isObject(projectRaw.qa) ? projectRaw.qa : {}
  const qa: Record<string, boolean> = {}
  for (const [k, v] of Object.entries(qaRaw)) {
    if (typeof v === 'boolean') qa[k] = v
  }

  let testReport: TestReport | undefined
  if (isObject(projectRaw.testReport) && Array.isArray(projectRaw.testReport.checks)) {
    testReport = {
      checks: projectRaw.testReport.checks
        .filter(isObject)
        .map(c => {
          const paths = Array.isArray(c.paths)
            ? c.paths.filter((x): x is string => typeof x === 'string').slice(0, 20)
            : undefined
          const sev = c.severity
          const severity =
            sev === 'critical' || sev === 'warning' || sev === 'info' ? sev : undefined
          return {
            id: asString(c.id) || uid('check'),
            labelKey: asString(c.labelKey),
            ok: Boolean(c.ok),
            detail: asString(c.detail),
            ...(paths && paths.length ? { paths } : {}),
            ...(severity ? { severity } : {}),
          }
        }),
      ranAt: asString(projectRaw.testReport.ranAt) || now,
    }
  }

  const kind = KINDS.includes(projectRaw.kind as ProjectKind)
    ? (projectRaw.kind as ProjectKind)
    : 'static'
  const stage = STAGES.includes(projectRaw.stage as ProjectStage)
    ? (projectRaw.stage as ProjectStage)
    : 'development'
  const status = STATUSES.includes(projectRaw.status as ProjectStatus)
    ? (projectRaw.status as ProjectStatus)
    : 'active'

  if (source === 'legacy') {
    warnings.push('legacy_format')
  }
  if (rejected.length > 0) {
    warnings.push('some_files_rejected')
  }

  const project: Project = {
    id: uid('proj'),
    name: asString(projectRaw.name).trim() || 'Imported project',
    description: asString(projectRaw.description).trim(),
    kind,
    stage,
    status,
    files,
    snapshots,
    qa,
    testReport,
    createdAt: asString(projectRaw.createdAt) || now,
    updatedAt: now,
  }

  const acceptedFiles = files.filter(f => f.kind === 'file').length
  if (acceptedFiles === 0 && filesRaw.length > 0 && rejected.length > 0) {
    return {
      ok: false,
      errorKey: 'importNoValidFiles',
      report: {
        acceptedFiles: 0,
        rejected,
        warnings,
        source,
      },
    }
  }

  return {
    ok: true,
    project,
    report: {
      acceptedFiles,
      rejected,
      warnings,
      source,
    },
  }
}

/** Human-readable reason keys for UI (map to i18n). */
export function rejectReasonKey(reason: ImportRejectReason): string {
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
    case 'invalid_structure':
      return 'importRejectStructure'
    case 'invalid_json':
      return 'importInvalidJson'
    case 'empty_content':
      return 'importRejectEmpty'
    default:
      return 'importRejectStructure'
  }
}
