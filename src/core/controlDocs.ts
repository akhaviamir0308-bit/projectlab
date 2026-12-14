/**
 * Project control log — three documentation files from project metadata.
 */
import type { Project, ProjectFile } from './types'
import { uid } from './uid'

function now() {
  return new Date().toISOString()
}

export function buildControlDocs(project: Project): ProjectFile[] {
  const ts = now()
  const fileCount = project.files.filter(f => f.kind === 'file').length
  const snapCount = project.snapshots.length
  const qaDone = Object.values(project.qa || {}).filter(Boolean).length

  const spec = [
    `# Spec — ${project.name}`,
    ``,
    `Kind: ${project.kind}`,
    `Stage: ${project.stage}`,
    `Status: ${project.status}`,
    ``,
    `## Description`,
    project.description || '(none)',
    ``,
    `## Files`,
    `Count: ${fileCount}`,
    ...project.files
      .filter(f => f.kind === 'file')
      .map(f => `- ${f.path}`),
    ``,
    `Generated: ${ts}`,
  ].join('\n')

  const decisions = [
    `# Decisions — ${project.name}`,
    ``,
    `- Project kind: ${project.kind}`,
    `- Current stage: ${project.stage}`,
    `- Snapshots taken: ${snapCount}`,
    `- QA items checked: ${qaDone}`,
    ``,
    `## Notes`,
    `Record architecture and product decisions here as the project evolves.`,
    ``,
    `Generated: ${ts}`,
  ].join('\n')

  const status = [
    `# Status — ${project.name}`,
    ``,
    `Updated: ${ts}`,
    `Stage: ${project.stage}`,
    `Status: ${project.status}`,
    `Files: ${fileCount}`,
    `Snapshots: ${snapCount}`,
    `Last test: ${project.testReport?.ranAt || 'never'}`,
    ``,
    `## Next`,
    `- Keep editing files`,
    `- Run structural tests before publish`,
    `- Export ZIP when quality score is ready`,
  ].join('\n')

  return [
    {
      id: uid('file'),
      path: 'docs/spec.txt',
      kind: 'file',
      content: spec,
      updatedAt: ts,
    },
    {
      id: uid('file'),
      path: 'docs/decisions.txt',
      kind: 'file',
      content: decisions,
      updatedAt: ts,
    },
    {
      id: uid('file'),
      path: 'docs/status.txt',
      kind: 'file',
      content: status,
      updatedAt: ts,
    },
    {
      id: uid('folder'),
      path: 'docs',
      kind: 'folder',
      updatedAt: ts,
    },
  ]
}

/** Merge control docs into existing file list (overwrite same paths). */
export function mergeControlDocs(
  existing: ProjectFile[],
  docs: ProjectFile[],
): ProjectFile[] {
  const map = new Map(existing.map(f => [f.path, f]))
  for (const d of docs) map.set(d.path, d)
  return [...map.values()].sort((a, b) => a.path.localeCompare(b.path))
}
