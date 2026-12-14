/**
 * Build static HTML preview for iframe srcdoc.
 */
import type { ProjectFile } from './types'

export interface PreviewResult {
  html: string
  entry: string
  errors: string[]
}

function listFiles(files: ProjectFile[]): ProjectFile[] {
  return files.filter(f => f.kind === 'file')
}

function findEntry(files: ProjectFile[], page?: string): string | null {
  if (page) {
    const hit = files.find(f => f.path === page)
    if (hit) return hit.path
  }
  const index = files.find(
    f => f.path === 'index.html' || f.path.endsWith('/index.html'),
  )
  return index?.path || files.find(f => f.path.endsWith('.html'))?.path || null
}

/**
 * Inline same-origin-ish assets into a single HTML document for srcdoc.
 * CSS is inlined; relative script/src left as-is (limited in srcdoc).
 */
export function buildPreview(filesAll: ProjectFile[], page?: string): PreviewResult | null {
  const files = listFiles(filesAll)
  const entry = findEntry(files, page)
  if (!entry) {
    return {
      html: '<!DOCTYPE html><html><body><p>No HTML entry found. Create index.html.</p></body></html>',
      entry: '',
      errors: ['no-entry'],
    }
  }

  const entryFile = files.find(f => f.path === entry)!
  let html = entryFile.content || ''
  const errors: string[] = []

  // Inline local CSS linked with relative href
  html = html.replace(
    /<link\b[^>]*href=["']([^"']+\.css)["'][^>]*>/gi,
    (full, href: string) => {
      if (/^(https?:|\/\/)/i.test(href)) return full
      const resolved = resolveFrom(entry, href)
      const cssFile = files.find(f => f.path === resolved)
      if (!cssFile) {
        errors.push(`missing-css:${resolved}`)
        return `<!-- missing ${resolved} -->`
      }
      return `<style data-origin="${resolved}">\n${cssFile.content || ''}\n</style>`
    },
  )

  // Inject error bridge
  const bridge = `
<script>
(function(){
  function send(type, message){
    try { parent.postMessage({ source: 'projectlab-preview', type: type, message: message }, '*'); } catch(e) {}
  }
  window.addEventListener('error', function(e){ send('error', e.message || 'error'); });
  window.addEventListener('unhandledrejection', function(e){ send('error', String(e.reason || 'rejection')); });
})();
</script>`

  if (/<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, bridge + '</head>')
  } else {
    html = bridge + html
  }

  return { html, entry, errors }
}

function resolveFrom(fromPath: string, ref: string): string {
  const baseDir = fromPath.includes('/')
    ? fromPath.split('/').slice(0, -1).join('/')
    : ''
  const parts = (baseDir ? baseDir + '/' + ref : ref).split('/')
  const stack: string[] = []
  for (const p of parts) {
    if (!p || p === '.') continue
    if (p === '..') {
      stack.pop()
      continue
    }
    stack.push(p)
  }
  return stack.join('/')
}
