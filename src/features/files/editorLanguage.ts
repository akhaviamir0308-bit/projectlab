/**
 * Map file path → CodeMirror language support.
 */
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { javascript } from '@codemirror/lang-javascript'
import { json } from '@codemirror/lang-json'
import { markdown } from '@codemirror/lang-markdown'
import type { Extension } from '@codemirror/state'

export function languageExtensionForPath(path: string): Extension | null {
  const lower = path.toLowerCase()
  const ext = lower.includes('.') ? lower.slice(lower.lastIndexOf('.')) : ''

  switch (ext) {
    case '.html':
    case '.htm':
      return html()
    case '.css':
      return css()
    case '.js':
    case '.mjs':
    case '.cjs':
    case '.jsx':
      return javascript({ jsx: true })
    case '.ts':
    case '.tsx':
      return javascript({ typescript: true, jsx: true })
    case '.json':
      return json()
    case '.md':
    case '.markdown':
      return markdown()
    default:
      return null
  }
}
