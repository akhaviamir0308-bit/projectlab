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
    expect(c?.severity).toBe('critical')
  })

  it('passes hasIndex when index.html exists', () => {
    const report = runProjectTests(
      baseProject({
        files: [file('index.html', '<html><title>T</title><meta name="viewport" content="w"></html>'), file('styles.css', 'body{}')],
      }),
    )
    expect(report.checks.find(x => x.id === 'hasIndex')?.ok).toBe(true)
    expect(report.checks.find(x => x.id === 'hasCss')?.ok).toBe(true)
    expect(report.checks.find(x => x.id === 'hasTitle')?.ok).toBe(true)
    expect(report.checks.find(x => x.id === 'hasViewport')?.ok).toBe(true)
  })

  it('detects empty files with paths', () => {
    const report = runProjectTests(
      baseProject({ files: [file('index.html', ''), file('styles.css', 'a{}')] }),
    )
    const c = report.checks.find(x => x.id === 'notEmpty')
    expect(c?.ok).toBe(false)
    expect(c?.paths).toContain('index.html')
  })

  it('detects secrets with paths', () => {
    const report = runProjectTests(
      baseProject({
        files: [
          file('index.html', '<html><title>x</title></html>'),
          file('config.js', 'const api_key = "secret123"'),
        ],
      }),
    )
    const c = report.checks.find(x => x.id === 'noSecrets')
    expect(c?.ok).toBe(false)
    expect(c?.paths).toContain('config.js')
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

  it('react-vite requires package.json and entry', () => {
    const report = runProjectTests(
      baseProject({
        kind: 'react-vite',
        files: [file('src/App.tsx', 'export default function App(){return null}')],
      }),
    )
    expect(report.checks.find(x => x.id === 'hasPackageJson')?.ok).toBe(false)
    expect(report.checks.find(x => x.id === 'hasReactEntry')?.ok).toBe(true)
    expect(report.checks.find(x => x.id === 'hasIndex')?.ok).toBe(true) // relaxed for react
  })

  it('react-vite passes with package.json build script', () => {
    const report = runProjectTests(
      baseProject({
        kind: 'react-vite',
        files: [
          file('package.json', JSON.stringify({ scripts: { build: 'vite build' } })),
          file('src/main.tsx', 'import "./App"'),
          file('vite.config.ts', 'export default {}'),
        ],
      }),
    )
    expect(report.checks.find(x => x.id === 'hasPackageJson')?.ok).toBe(true)
    expect(report.checks.find(x => x.id === 'hasBuildScript')?.ok).toBe(true)
    expect(report.checks.find(x => x.id === 'hasReactEntry')?.ok).toBe(true)
    expect(report.checks.find(x => x.id === 'hasViteConfig')?.ok).toBe(true)
  })
})
