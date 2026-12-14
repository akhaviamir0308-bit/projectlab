import { describe, expect, it } from 'vitest'
import type { ProjectFile } from './types'
import { searchProjectFiles } from './projectSearch'

function f(id: string, path: string, content: string): ProjectFile {
  return { id, path, kind: 'file', content, updatedAt: '2026-01-01T00:00:00.000Z' }
}

describe('searchProjectFiles', () => {
  const files = [
    f('1', 'index.html', '<h1>Hello World</h1>\n<p>hello again</p>'),
    f('2', 'styles.css', 'body { color: red; }\n.h1 { color: blue; }'),
    f('3', 'empty.txt', ''),
  ]

  it('returns empty for blank query', () => {
    expect(searchProjectFiles(files, '  ')).toEqual([])
  })

  it('finds case-insensitive matches by default', () => {
    const hits = searchProjectFiles(files, 'hello')
    expect(hits.length).toBeGreaterThanOrEqual(2)
    expect(hits[0].path).toBe('index.html')
    expect(hits[0].line).toBe(1)
  })

  it('respects maxHits', () => {
    const hits = searchProjectFiles(files, 'e', { maxHits: 3 })
    expect(hits.length).toBeLessThanOrEqual(3)
  })

  it('case-sensitive mode', () => {
    const hits = searchProjectFiles(files, 'Hello', { caseSensitive: true })
    expect(hits.every(h => h.preview.includes('Hello'))).toBe(true)
  })
})
