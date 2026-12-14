/**
 * Snapshot helpers — pure.
 */
import type { Project, ProjectFile, Snapshot } from './types'
import { uid } from './uid'

/** Label used for automatic snapshots */
export const AUTO_SNAPSHOT_LABEL = 'auto'

/** Keep at most this many auto snapshots (oldest pruned) */
export const MAX_AUTO_SNAPSHOTS = 5

/** Minimum interval between auto snapshots (ms) — avoids spam on rapid edits */
export const AUTO_SNAPSHOT_MIN_INTERVAL_MS = 2 * 60 * 1000

function deepCopyFiles(files: ProjectFile[]): ProjectFile[] {
  return files.map(f => ({
    ...f,
    content: f.content !== undefined ? f.content : undefined,
  }))
}

export function isAutoSnapshot(snap: Snapshot): boolean {
  return snap.label.trim().toLowerCase() === AUTO_SNAPSHOT_LABEL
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

/** Create an auto-labeled snapshot of the current project files. */
export function createAutoSnapshot(project: Project): Snapshot {
  return createSnapshot(project, AUTO_SNAPSHOT_LABEL, 'auto')
}

/**
 * Keep only the newest MAX_AUTO_SNAPSHOTS auto snapshots.
 * Manual snapshots are untouched.
 */
export function pruneAutoSnapshots(snapshots: Snapshot[]): Snapshot[] {
  const autos = snapshots
    .filter(isAutoSnapshot)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const keepAutoIds = new Set(autos.slice(0, MAX_AUTO_SNAPSHOTS).map(s => s.id))
  return snapshots.filter(s => !isAutoSnapshot(s) || keepAutoIds.has(s.id))
}

/** Convert an auto snapshot to a manual one (user-chosen label). */
export function promoteAutoSnapshot(
  snapshots: Snapshot[],
  id: string,
  newLabel: string,
): Snapshot[] {
  const label = newLabel.trim() || 'Snapshot'
  return snapshots.map(s =>
    s.id === id && isAutoSnapshot(s)
      ? { ...s, label, note: s.note === 'auto' ? '' : s.note }
      : s,
  )
}

/** Apply a snapshot's files onto a project (returns new project fields). */
export function restoreSnapshot(
  _project: Project,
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

/** Rough fingerprint of project files for change detection. */
export function filesFingerprint(files: ProjectFile[]): string {
  return files
    .filter(f => f.kind === 'file')
    .map(f => `${f.path}:${f.updatedAt}:${(f.content || '').length}`)
    .sort()
    .join('|')
}

/**
 * Decide whether to append an auto snapshot after a successful save.
 * Returns the next snapshots array, or null if no auto snapshot needed.
 */
export function maybeAppendAutoSnapshot(
  previous: Project | null,
  next: Project,
  nowMs: number = Date.now(),
): Snapshot[] | null {
  if (!previous) return null
  if (filesFingerprint(previous.files) === filesFingerprint(next.files)) {
    return null
  }

  const existingAutos = next.snapshots.filter(isAutoSnapshot)
  const latestAuto = existingAutos
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  if (latestAuto) {
    const age = nowMs - new Date(latestAuto.createdAt).getTime()
    if (age < AUTO_SNAPSHOT_MIN_INTERVAL_MS) return null
  }

  const auto = createAutoSnapshot(next)
  const withAuto = [auto, ...next.snapshots]
  return pruneAutoSnapshots(withAuto)
}
