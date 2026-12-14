import { describe, it, expect } from 'vitest'
import { runProjectTests } from './projectTests'
import type { Project, ProjectFile } from './types'

function file(path: string, content = 'x'): ProjectFile {
  return {
    id: path,
    path,
    kind: 'file',
    content,
    updatedAt: new Date().toISOString(),
  }
}

function baseProject(over: Partial<Project> = {}): Project {
  return {
    id: 'p1',
    name: 'Test',
    description: '',
    kind: 'static',
    stage: 'development',
    status: 'active',
    files: [],
    snapshots: [],
    qa: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...over,
  }
}

describe('runProjectTests', () => {
  it('fails hasIndex when missing', () => {
    const report = runProjectTests(baseProject({ files: [file('app.js', 'console.log(1)')] }))
    const c = report.checks.find(x => x.id === 'hasIndex')
    expect(c?.ok).toBe(false)
  })

  it('passes hasIndex when index.html exists', () => {
    const report = runProjectTests(
      baseProject({
        files: [file('index.html', '<html></html>'), file('styles.css', 'body{}')],
      }),
    )
    expect(report.checks.find(x => x.id === 'hasIndex')?.ok).toBe(true)
    expect(report.checks.find(x => x.id === 'hasCss')?.ok).toBe(true)
  })

  it('detects empty files', () => {
    const report = runProjectTests(
      baseProject({ files: [file('index.html', ''), file('styles.css', 'a{}')] }),
    )
    expect(report.checks.find(x => x.id === 'notEmpty')?.ok).toBe(false)
  })

  it('detects secrets', () => {
    const report = runProjectTests(
      baseProject({
        files: [
          file('index.html', '<html></html>'),
          file('config.js', 'const api_key = "secret123"'),
        ],
      }),
    )
    expect(report.checks.find(x => x.id === 'noSecrets')?.ok).toBe(false)
  })

  it('checks snapshot presence', () => {
    const without = runProjectTests(
      baseProject({ files: [file('index.html', '<html></html>')] }),
    )
    expect(without.checks.find(x => x.id === 'hasSnapshot')?.ok).toBe(false)

    const withSnap = runProjectTests(
      baseProject({
        files: [file('index.html', '<html></html>')],
        snapshots: [
          {
            id: 's1',
            label: 'v1',
            note: '',
            stage: 'development',
            files: [],
            createdAt: new Date().toISOString(),
          },
        ],
      }),
    )
    expect(withSnap.checks.find(x => x.id === 'hasSnapshot')?.ok).toBe(true)
  })
})
