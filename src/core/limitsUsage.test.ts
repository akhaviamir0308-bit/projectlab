import { describe, expect, it } from 'vitest'
import type { ProjectFile } from './types'
import { LIMITS } from './types'
import { computeLimitsUsage, formatBytes, wouldExceedLimits } from './limitsUsage'

function f(path: string, content: string): ProjectFile {
  return {
    id: path,
    path,
    kind: 'file',
    content,
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('limitsUsage', () => {
  it('computes file count and size', () => {
    const files = [f('a.html', 'hello'), f('b.css', 'body{}')]
    const u = computeLimitsUsage(files)
    expect(u.fileCount).toBe(2)
    expect(u.maxFiles).toBe(LIMITS.maxFiles)
    expect(u.totalBytes).toBeGreaterThan(0)
    expect(u.atFileLimit).toBe(false)
  })

  it('detects near and at file limit', () => {
    const files = Array.from({ length: LIMITS.maxFiles }, (_, i) =>
      f(`f${i}.txt`, 'x'),
    )
    const u = computeLimitsUsage(files)
    expect(u.atFileLimit).toBe(true)
    expect(u.fileRatio).toBe(1)
  })

  it('wouldExceedLimits for too many files', () => {
    const files = Array.from({ length: LIMITS.maxFiles }, (_, i) =>
      f(`f${i}.txt`, 'x'),
    )
    expect(wouldExceedLimits(files, 'new.txt', 'hi')).toBe('too_many_files')
  })

  it('wouldExceedLimits for single file size', () => {
    const big = 'x'.repeat(LIMITS.maxFileBytes + 10)
    expect(wouldExceedLimits([], 'big.txt', big)).toBe('file_too_large')
  })

  it('formatBytes', () => {
    expect(formatBytes(500)).toMatch(/B/)
    expect(formatBytes(2048)).toMatch(/KB/)
  })
})
