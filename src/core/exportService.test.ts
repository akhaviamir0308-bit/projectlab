import { describe, expect, it } from 'vitest'
import type { Project } from './types'
import {
  PROJECT_EXPORT_FORMAT,
  PROJECT_EXPORT_VERSION,
  buildFullProjectExport,
  safeFilename,
} from './exportService'

const sample: Project = {
  id: 'p1',
  name: 'My Site',
  description: 'demo',
  kind: 'static',
  stage: 'development',
  status: 'active',
  files: [
    {
      id: 'f1',
      path: 'index.html',
      kind: 'file',
      content: '<h1>hi</h1>',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  snapshots: [],
  qa: { qa_desktop: true },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('exportService', () => {
  it('builds full project envelope', async () => {
    const { envelope, filename, blob } = buildFullProjectExport(sample)
    expect(envelope.format).toBe(PROJECT_EXPORT_FORMAT)
    expect(envelope.version).toBe(PROJECT_EXPORT_VERSION)
    expect(envelope.project.name).toBe('My Site')
    expect(envelope.project.files).toHaveLength(1)
    expect(filename).toMatch(/My_Site-full-/)
    expect(filename.endsWith('.json')).toBe(true)
    const text = await blob.text()
    const parsed = JSON.parse(text)
    expect(parsed.format).toBe(PROJECT_EXPORT_FORMAT)
    expect(parsed.project.qa.qa_desktop).toBe(true)
  })

  it('safeFilename strips unsafe chars', () => {
    expect(safeFilename('a/b:c*')).not.toMatch(/[/:*]/)
  })
})
