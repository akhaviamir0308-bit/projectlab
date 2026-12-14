/**
 * Snapshot helpers — pure.
 */
import type { Project, ProjectFile, Snapshot, ProjectStage } from './types'
import { uid } from './uid'

function deepCopyFiles(files: ProjectFile[]): ProjectFile[] {
  return files.map(f => ({
    ...f,
    content: f.content !== undefined ? f.content : undefined,
  }))
}

export function createSnapshot(
  project: Project,
  label: string,
  note: string,
): Snapshot {
  return {
    id: uid('snap'),
    label: label.trim() || 'Snapshot',
    note: note.trim(),
    stage: project.stage,
    files: deepCopyFiles(project.files),
    createdAt: new Date().toISOString(),
  }
}

/** Apply a snapshot's files onto a project (returns new project fields). */
export function restoreSnapshot(
  project: Project,
  snap: Snapshot,
): Pick<Project, 'files' | 'updatedAt'> {
  return {
    files: deepCopyFiles(snap.files),
    updatedAt: new Date().toISOString(),
  }
}

export function deleteSnapshot(
  snapshots: Snapshot[],
  id: string,
): Snapshot[] {
  return snapshots.filter(s => s.id !== id)
}
