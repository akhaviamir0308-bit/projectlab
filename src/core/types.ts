/**
 * ProjectLab — core domain types
 */

export type Language = 'fa' | 'en'
export type Theme = 'dark' | 'light'

export type ProjectKind = 'static' | 'react-vite' | 'needs-backend'
export type ProjectStage =
  | 'discovery'
  | 'planning'
  | 'design'
  | 'development'
  | 'testing'
  | 'published'
export type ProjectStatus = 'active' | 'archived' | 'completed'

export type WorkspaceTab =
  | 'files'
  | 'preview'
  | 'versions'
  | 'publish'
  | 'settings'

export interface ProjectFile {
  id: string
  /** Normalized path: no leading/trailing slash, no `..`, forward slashes only */
  path: string
  kind: 'file' | 'folder'
  /** Only for kind === 'file' */
  content?: string
  updatedAt: string
}

export interface Snapshot {
  id: string
  label: string
  note: string
  stage: ProjectStage
  files: ProjectFile[]
  createdAt: string
}

export interface TestCheck {
  id: string
  labelKey: string
  ok: boolean
  detail: string
}

export interface TestReport {
  checks: TestCheck[]
  ranAt: string
}

export type QualityLevel = 'blocked' | 'needs_work' | 'almost' | 'ready'

export interface QualityReport {
  score: number
  level: QualityLevel
  levelLabelFa: string
  levelLabelEn: string
  critical: string[]
  warnings: string[]
  strengths: string[]
  publishBlocked: boolean
}

export interface Project {
  id: string
  name: string
  description: string
  kind: ProjectKind
  stage: ProjectStage
  status: ProjectStatus
  files: ProjectFile[]
  snapshots: Snapshot[]
  qa: Record<string, boolean>
  testReport?: TestReport
  createdAt: string
  updatedAt: string
}

/** Manual QA checklist keys */
export const QA_KEYS = [
  'qa_desktop',
  'qa_mobile',
  'qa_links',
  'qa_content',
  'qa_forms',
] as const

export type QaKey = (typeof QA_KEYS)[number]

/** ZIP / import limits */
export const LIMITS = {
  maxFiles: 200,
  maxFileBytes: 500 * 1024,
  maxTotalBytes: 10 * 1024 * 1024,
  allowedExtensions: [
    '.html', '.htm', '.css', '.js', '.mjs', '.cjs',
    '.ts', '.tsx', '.jsx', '.json', '.md', '.txt',
    '.svg', '.map',
  ],
} as const
