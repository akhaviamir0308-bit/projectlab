import { describe, it, expect } from 'vitest'
import {
  normalizePath,
  isValidPath,
  canCreatePath,
  resolveUnderFolder,
} from './pathValidation'
import type { ProjectFile } from './types'

function file(path: string, kind: 'file' | 'folder' = 'file'): ProjectFile {
  return {
    id: path,
    path,
    kind,
    content: kind === 'file' ? '' : undefined,
    updatedAt: new Date().toISOString(),
  }
}

describe('normalizePath', () => {
  it('trims and collapses slashes', () => {
    expect(normalizePath('  src//app.js  ')).toBe('src/app.js')
  })
  it('converts backslashes', () => {
    expect(normalizePath('src\\app.js')).toBe('src/app.js')
  })
  it('strips leading and trailing slashes', () => {
    expect(normalizePath('/src/app.js/')).toBe('src/app.js')
  })
  it('returns empty for blank', () => {
    expect(normalizePath('   ')).toBe('')
    expect(normalizePath('///')).toBe('')
  })
})

describe('isValidPath', () => {
  it('accepts normal paths', () => {
    expect(isValidPath('index.html')).toBe(true)
    expect(isValidPath('src/app.js')).toBe(true)
    expect(isValidPath('docs/spec.txt')).toBe(true)
  })
  it('rejects empty and dots', () => {
    expect(isValidPath('')).toBe(false)
    expect(isValidPath('.')).toBe(false)
    expect(isValidPath('..')).toBe(false)
    expect(isValidPath('src/..')).toBe(false)
    expect(isValidPath('src/../x')).toBe(false)
  })
  it('rejects absolute and forbidden chars', () => {
    expect(isValidPath('/index.html')).toBe(false)
    expect(isValidPath('C:\\\\x')).toBe(false)
    expect(isValidPath('a:b')).toBe(false)
    expect(isValidPath('foo<bar')).toBe(false)
    expect(isValidPath('foo|bar')).toBe(false)
    expect(isValidPath('foo?bar')).toBe(false)
  })
  it('rejects trailing slash and empty segments', () => {
    expect(isValidPath('src/')).toBe(false)
    expect(isValidPath('src//app')).toBe(false) // after normalize would be ok, but isValidPath expects normalized
  })
})

describe('canCreatePath', () => {
  const existing = [
    file('index.html'),
    file('src', 'folder'),
    file('src/app.js'),
  ]

  it('allows new unique path', () => {
    expect(canCreatePath('styles.css', 'file', existing)).toEqual({ ok: true })
    expect(canCreatePath('src/utils', 'folder', existing)).toEqual({ ok: true })
  })

  it('rejects existing path', () => {
    expect(canCreatePath('index.html', 'file', existing).ok).toBe(false)
    expect(canCreatePath('src', 'folder', existing).ok).toBe(false)
  })

  it('rejects file under file parent', () => {
    // index.html is a file — cannot create index.html/foo
    const r = canCreatePath('index.html/extra.js', 'file', existing)
    expect(r.ok).toBe(false)
    if (r.ok === false) expect(r.errorKey).toBe('pathConflict')
  })

  it('rejects creating file that is prefix of existing children', () => {
    // trying to turn "src" into a file while src/app.js exists
    // but "src" already exists as folder — pathExists
    const r = canCreatePath('src', 'file', existing)
    expect(r.ok).toBe(false)
  })

  it('rejects invalid names', () => {
    expect(canCreatePath('..', 'file', []).ok).toBe(false)
    expect(canCreatePath('', 'file', []).ok).toBe(false)
    expect(canCreatePath('foo/../bar', 'file', []).ok).toBe(false)
  })
})

describe('resolveUnderFolder', () => {
  it('joins bare name with folder', () => {
    expect(resolveUnderFolder('app.js', 'src')).toBe('src/app.js')
  })
  it('keeps full path as-is', () => {
    expect(resolveUnderFolder('lib/util.js', 'src')).toBe('lib/util.js')
  })
  it('handles root folder', () => {
    expect(resolveUnderFolder('index.html', '')).toBe('index.html')
  })
})
