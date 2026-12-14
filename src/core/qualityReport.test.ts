import { describe, it, expect } from 'vitest'
import { buildQualityReport } from './qualityReport'
import type { Project, TestReport } from './types'

function project(over: Partial<Project> = {}): Project {
  return {
    id: 'p1',
    name: 'Q',
    description: '',
    kind: 'static',
    stage: 'development',
    status: 'active',
    files: [
      {
        id: '1',
        path: 'index.html',
        kind: 'file',
        content: '<html></html>',
        updatedAt: new Date().toISOString(),
      },
    ],
    snapshots: [
      {
        id: 's',
        label: 'a',
        note: '',
        stage: 'development',
        files: [],
        createdAt: new Date().toISOString(),
      },
    ],
    qa: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...over,
  }
}

function allPassReport(): TestReport {
  return {
    ranAt: new Date().toISOString(),
    checks: [
      { id: 'hasIndex', labelKey: 'tc_hasIndex', ok: true, detail: 'ok', severity: 'critical' },
      { id: 'notEmpty', labelKey: 'tc_notEmpty', ok: true, detail: 'ok', severity: 'critical' },
      { id: 'hasCss', labelKey: 'tc_hasCss', ok: true, detail: 'ok', severity: 'warning' },
      { id: 'brokenRefs', labelKey: 'tc_brokenRefs', ok: true, detail: 'ok', severity: 'warning' },
      { id: 'fileCount', labelKey: 'tc_fileCount', ok: true, detail: '1', severity: 'info' },
      { id: 'noSecrets', labelKey: 'tc_noSecrets', ok: true, detail: 'ok', severity: 'critical' },
      { id: 'hasSnapshot', labelKey: 'tc_hasSnapshot', ok: true, detail: 'ok', severity: 'warning' },
    ],
  }
}

describe('buildQualityReport', () => {
  it('blocks on critical failures and exposes issues with paths', () => {
    const report: TestReport = {
      ranAt: new Date().toISOString(),
      checks: [
        {
          id: 'hasIndex',
          labelKey: 'tc_hasIndex',
          ok: false,
          detail: 'fail',
          severity: 'critical',
          paths: [],
        },
        {
          id: 'noSecrets',
          labelKey: 'tc_noSecrets',
          ok: false,
          detail: 'fail',
          severity: 'critical',
          paths: ['config.js'],
        },
      ],
    }
    const q = buildQualityReport(project(), report, 0, 5)
    expect(q.publishBlocked).toBe(true)
    expect(q.level).toBe('blocked')
    expect(q.critical).toContain('hasIndex')
    expect(q.critical).toContain('noSecrets')
    expect(q.issues.some(i => i.id === 'noSecrets' && i.paths.includes('config.js'))).toBe(true)
  })

  it('scores high when tests and QA pass', () => {
    const q = buildQualityReport(project(), allPassReport(), 5, 5)
    expect(q.score).toBeGreaterThanOrEqual(80)
    expect(q.level).toBe('ready')
    expect(q.publishBlocked).toBe(false)
    expect(q.issues).toEqual([])
  })

  it('is needs_work with low QA and no strong process', () => {
    const weak = project({
      files: [],
      snapshots: [],
    })
    const q = buildQualityReport(weak, undefined, 0, 5)
    expect(q.score).toBeLessThan(40)
    expect(q.publishBlocked).toBe(true)
  })
})
