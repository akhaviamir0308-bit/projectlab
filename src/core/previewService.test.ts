import { describe, it, expect } from 'vitest'
import { buildPreview, listHtmlPages, describePreviewLimits } from './previewService'
import type { ProjectFile } from './types'

function file(path: string, content: string): ProjectFile {
  return {
    id: path,
    path,
    kind: 'file',
    content,
    updatedAt: new Date().toISOString(),
  }
}

describe('listHtmlPages', () => {
  it('lists and prefers index.html', () => {
    const pages = listHtmlPages([
      file('about.html', '<html></html>'),
      file('index.html', '<html></html>'),
      file('styles.css', 'body{}'),
    ])
    expect(pages[0]).toBe('index.html')
    expect(pages).toContain('about.html')
    expect(pages).not.toContain('styles.css')
  })
})

describe('buildPreview', () => {
  it('returns no-entry when missing html', () => {
    const r = buildPreview([file('app.js', 'console.log(1)')])
    expect(r.entry).toBe('')
    expect(r.errors).toContain('no-entry')
    expect(r.capabilities.mode).toBe('none')
  })

  it('inlines local css and reports missing css', () => {
    const ok = buildPreview([
      file(
        'index.html',
        '<html><head><link rel="stylesheet" href="styles.css"></head><body>Hi</body></html>',
      ),
      file('styles.css', 'body{color:red}'),
    ])
    expect(ok.entry).toBe('index.html')
    expect(ok.html).toContain('data-origin="styles.css"')
    expect(ok.html).toContain('body{color:red}')
    expect(ok.errors).toEqual([])

    const miss = buildPreview([
      file(
        'index.html',
        '<html><head><link rel="stylesheet" href="gone.css"></head><body></body></html>',
      ),
    ])
    expect(miss.errors.some(e => e.startsWith('missing-css:'))).toBe(true)
  })

  it('inlines classic script and skips type=module', () => {
    const r = buildPreview([
      file(
        'index.html',
        '<html><body><script src="app.js"></script><script type="module" src="mod.js"></script></body></html>',
      ),
      file('app.js', 'window.__x=1'),
      file('mod.js', 'export const a=1'),
    ])
    expect(r.html).toContain('data-origin="app.js"')
    expect(r.html).toContain('window.__x=1')
    expect(r.errors.some(e => e.startsWith('module-script-skipped:'))).toBe(true)
  })

  it('selects explicit page', () => {
    const r = buildPreview(
      [
        file('index.html', '<html><body>home</body></html>'),
        file('about.html', '<html><body>about-page</body></html>'),
      ],
      'about.html',
    )
    expect(r.entry).toBe('about.html')
    expect(r.html).toContain('about-page')
  })

  it('injects runtime error bridge', () => {
    const r = buildPreview([file('index.html', '<html><head></head><body></body></html>')])
    expect(r.html).toContain('projectlab-preview')
  })
})

describe('describePreviewLimits', () => {
  it('flags react for react-vite', () => {
    const d = describePreviewLimits('react-vite')
    expect(d.doesNot).toContain('react_bundle')
    expect(d.supports).toContain('inline_css')
  })
})
