import { describe, expect, it } from 'vitest'
import type { Project, ProjectFile } from './types'
import {
  AUTO_SNAPSHOT_LABEL,
  MAX_AUTO_SNAPSHOTS,
  createAutoSnapshot,
  createSnapshot,
  isAutoSnapshot,
  maybeAppendAutoSnapshot,
  pruneAutoSnapshots,
  promoteAutoSnapshot,
  filesFingerprint,
} from './snapshotService'

function file(path: string, content: string, updatedAt = '2026-01-01T00:00:00.000Z'): ProjectFile {
  return { id: path, path, kind: 'file', content, updatedAt }
}

function baseProject(files: ProjectFile[], snapshots: Project['snapshots'] = []): Project {
  return {
    id: 'p1',
    name: 'Test',
    description: '',
    kind: 'static',
    stage: 'development',
    status: 'active',
    files,
    snapshots,
    qa: {},
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('snapshotService', () => {
  it('marks auto snapshots by label', () => {
    const p = baseProject([file('a.html', 'x')])
    const auto = createAutoSnapshot(p)
    const manual = createSnapshot(p, 'before deploy', 'note')
    expect(isAutoSnapshot(auto)).toBe(true)
    expect(isAutoSnapshot(manual)).toBe(false)
    expect(auto.label).toBe(AUTO_SNAPSHOT_LABEL)
  })

  it('prunes auto snapshots to MAX_AUTO_SNAPSHOTS', () => {
    const p = baseProject([file('a.html', 'x')])
    const autos = Array.from({ length: MAX_AUTO_SNAPSHOTS + 3 }, (_, i) => {
      const s = createAutoSnapshot(p)
      return { ...s, id: `a${i}`, createdAt: `2026-01-0${i + 1}T00:00:00.000Z` }
    })
    const manual = createSnapshot(p, 'keep-me', '')
    const pruned = pruneAutoSnapshots([manual, ...autos])
    expect(pruned.filter(isAutoSnapshot)).toHaveLength(MAX_AUTO_SNAPSHOTS)
    expect(pruned.some(s => s.label === 'keep-me')).toBe(true)
  })

  it('promotes auto to manual', () => {
    const p = baseProject([file('a.html', 'x')])
    const auto = createAutoSnapshot(p)
    const next = promoteAutoSnapshot([auto], auto.id, 'Milestone')
    expect(isAutoSnapshot(next[0])).toBe(false)
    expect(next[0].label).toBe('Milestone')
  })

  it('maybeAppendAutoSnapshot only when files changed and interval passed', () => {
    const prev = baseProject([file('a.html', 'old', '2026-01-01T00:00:00.000Z')])
    const next = baseProject(
      [file('a.html', 'new', '2026-01-01T00:05:00.000Z')],
      [],
    )
    const t0 = Date.parse('2026-01-01T00:10:00.000Z')
    const appended = maybeAppendAutoSnapshot(prev, next, t0)
    expect(appended).not.toBeNull()
    expect(appended!.filter(isAutoSnapshot).length).toBe(1)

    // same fingerprint -> no auto
    const same = maybeAppendAutoSnapshot(next, next, t0 + 10_000)
    expect(same).toBeNull()

    // too soon after last auto
    const withAuto = { ...next, snapshots: appended! }
    const soon = maybeAppendAutoSnapshot(
      prev,
      { ...withAuto, files: [file('a.html', 'newer', '2026-01-01T00:11:00.000Z')] },
      t0 + 30_000,
    )
    expect(soon).toBeNull()
  })

  it('filesFingerprint changes with content length', () => {
    const a = filesFingerprint([file('a.html', 'x')])
    const b = filesFingerprint([file('a.html', 'xy')])
    expect(a).not.toBe(b)
  })
})
