/**
 * Build static HTML preview for iframe srcdoc.
 * Stage 3: multi-page, inline local CSS/JS, honest errors — never misleading.
 */
import type { ProjectFile } from './types'

export interface PreviewResult {
  html: string
  entry: string
  /** Build-time issues (missing assets, no entry, etc.) */
  errors: string[]
  /** Human-readable capability flags for honesty UI */
  capabilities: PreviewCapabilities
}

export interface PreviewCapabilities {
  mode: 'static' | 'none'
  multiPage: boolean
  inlineCss: boolean
  inlineClassicJs: boolean
  esModules: boolean
  react: boolean
  notes: string[]
}

function listFiles(files: ProjectFile[]): ProjectFile[] {
  return files.filter(f => f.kind === 'file')
}

export function listHtmlPages(filesAll: ProjectFile[]): string[] {
  return listFiles(filesAll)
    .filter(f => f.path.endsWith('.html') || f.path.endsWith('.htm'))
    .map(f => f.path)
    .sort((a, b) => {
      // index.html first
      if (a === 'index.html' || a.endsWith('/index.html')) return -1
      if (b === 'index.html' || b.endsWith('/index.html')) return 1
      return a.localeCompare(b)
    })
}

function findEntry(files: ProjectFile[], page?: string): string | null {
  if (page) {
    const hit = files.find(f => f.path === page)
    if (hit) return hit.path
  }
  const index = files.find(
    f => f.path === 'index.html' || f.path.endsWith('/index.html'),
  )
  return index?.path || files.find(f => f.path.endsWith('.html') || f.path.endsWith('.htm'))?.path || null
}

function resolveFrom(fromPath: string, ref: string): string {
  const clean = ref.replace(/[?#].*$/, '')
  const baseDir = fromPath.includes('/')
    ? fromPath.split('/').slice(0, -1).join('/')
    : ''
  const parts = (baseDir ? baseDir + '/' + clean : clean).split('/')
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

function isExternal(url: string): boolean {
  return /^(https?:|\/\/|data:|blob:|mailto:|tel:)/i.test(url)
}

function detectCapabilities(files: ProjectFile[], hasEntry: boolean): PreviewCapabilities {
  const contents = files.map(f => f.content || '').join('\n')
  const hasModuleScript =
    /type\s*=\s*["']module["']/i.test(contents) ||
    /\bimport\s+/.test(contents) ||
    /\bexport\s+/.test(contents)
  const hasJsxTsx = files.some(f => /\.(tsx|jsx)$/i.test(f.path))
  const hasReactImport = /from\s+['"]react['"]/.test(contents) || /require\(['"]react['"]\)/.test(contents)

  return {
    mode: hasEntry ? 'static' : 'none',
    multiPage: listHtmlPages(files).length > 1,
    inlineCss: true,
    inlineClassicJs: true,
    esModules: false,
    react: false,
    notes: [
      ...(hasModuleScript || hasJsxTsx || hasReactImport
        ? ['es-modules-or-react-detected']
        : []),
    ],
  }
}

/**
 * Inline same-origin-ish assets into a single HTML document for srcdoc.
 * - Local CSS via <link> → <style>
 * - Local classic <script src> → inline <script> (not type=module)
 * Relative paths that cannot be resolved become explicit comments + errors.
 */
export function buildPreview(filesAll: ProjectFile[], page?: string): PreviewResult {
  const files = listFiles(filesAll)
  const entry = findEntry(files, page)
  const capabilities = detectCapabilities(files, Boolean(entry))

  if (!entry) {
    return {
      html:
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>No entry</title></head>' +
        '<body style="font-family:system-ui;padding:24px">' +
        '<p>No HTML entry found. Create <code>index.html</code>.</p>' +
        '</body></html>',
      entry: '',
      errors: ['no-entry'],
      capabilities,
    }
  }

  const entryFile = files.find(f => f.path === entry)!
  let html = entryFile.content || ''
  const errors: string[] = []

  // Inline local CSS linked with relative href
  html = html.replace(
    /<link\b([^>]*?)href\s*=\s*["']([^"']+)["']([^>]*)>/gi,
    (full, pre: string, href: string, post: string) => {
      if (isExternal(href)) return full
      // only treat stylesheet-ish links
      const attrs = `${pre} ${post}`
      const isCss =
        /\.css(\?|#|$)/i.test(href) ||
        /rel\s*=\s*["']stylesheet["']/i.test(attrs)
      if (!isCss) return full
      const resolved = resolveFrom(entry, href)
      const cssFile = files.find(f => f.path === resolved)
      if (!cssFile) {
        errors.push(`missing-css:${resolved}`)
        return `<!-- ProjectLab: missing CSS ${resolved} -->`
      }
      return `<style data-origin="${resolved}">\n${cssFile.content || ''}\n</style>`
    },
  )

  // Inline local classic scripts (skip type=module)
  html = html.replace(
    /<script\b([^>]*)\bsrc\s*=\s*["']([^"']+)["']([^>]*)>\s*<\/script>/gi,
    (full, pre: string, src: string, post: string) => {
      if (isExternal(src)) return full
      const attrs = `${pre} ${post}`
      if (/type\s*=\s*["']module["']/i.test(attrs)) {
        errors.push(`module-script-skipped:${src}`)
        return `<!-- ProjectLab: ES module not inlined (${src}). Static preview does not run type=module. -->`
      }
      const resolved = resolveFrom(entry, src)
      const jsFile = files.find(f => f.path === resolved)
      if (!jsFile) {
        errors.push(`missing-js:${resolved}`)
        return `<!-- ProjectLab: missing script ${resolved} -->`
      }
      return `<script data-origin="${resolved}">\n${jsFile.content || ''}\n</script>`
    },
  )

  // Error bridge for runtime
  const bridge = `
<script data-projectlab-bridge>
(function(){
  function send(type, message, extra){
    try {
      parent.postMessage({
        source: 'projectlab-preview',
        type: type,
        message: message,
        extra: extra || null
      }, '*');
    } catch(e) {}
  }
  window.addEventListener('error', function(e){
    var msg = e.message || 'error';
    var file = e.filename || '';
    var line = e.lineno || 0;
    send('error', msg, { file: file, line: line });
  });
  window.addEventListener('unhandledrejection', function(e){
    send('error', String(e.reason || 'rejection'), null);
  });
})();
</script>`

  if (/<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, bridge + '</head>')
  } else if (/<body\b/i.test(html)) {
    html = html.replace(/<body\b[^>]*>/i, m => m + bridge)
  } else {
    html = bridge + html
  }

  return { html, entry, errors, capabilities }
}

/** Pure helper for tests / UI: describe what preview will / will not do */
export function describePreviewLimits(kind: string): {
  supports: string[]
  doesNot: string[]
} {
  const supports = [
    'html_entry',
    'inline_css',
    'inline_classic_js',
    'multi_page',
    'viewports',
    'runtime_errors',
  ]
  const doesNot = [
    'es_modules',
    'npm_packages',
    'server_apis',
    'real_deploy_parity',
  ]
  if (kind === 'react-vite' || kind === 'needs-backend') {
    doesNot.unshift('react_bundle')
  }
  return { supports, doesNot }
}
