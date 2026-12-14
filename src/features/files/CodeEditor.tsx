import { useMemo } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { EditorView, keymap } from '@codemirror/view'
import { search, searchKeymap, highlightSelectionMatches } from '@codemirror/search'
import { oneDark } from '@codemirror/theme-one-dark'
import type { Theme } from '../../core/types'
import { languageExtensionForPath } from './editorLanguage'

interface Props {
  path: string
  value: string
  theme: Theme
  onChange: (value: string) => void
  onSave?: () => void
}

export function CodeEditor({ path, value, theme, onChange, onSave }: Props) {
  const extensions = useMemo(() => {
    const list = [
      EditorView.lineWrapping,
      search({ top: true }),
      highlightSelectionMatches(),
      keymap.of(searchKeymap),
      EditorView.theme({
        '&': { height: '100%', fontSize: '13px' },
        '.cm-scroller': {
          overflow: 'auto',
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        },
        '.cm-content': { padding: '12px 0' },
        '.cm-focused': { outline: 'none' },
      }),
    ]
    const lang = languageExtensionForPath(path)
    if (lang) list.push(lang)
    if (theme === 'dark') list.push(oneDark)
    return list
  }, [path, theme])

  return (
    <div className="cm-editor-shell">
      <CodeMirror
        value={value}
        height="100%"
        theme={theme === 'dark' ? 'dark' : 'light'}
        extensions={extensions}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: true,
          highlightSelectionMatches: true,
          bracketMatching: true,
          autocompletion: true,
          tabSize: 2,
          searchKeymap: true,
        }}
        onChange={onChange}
        onKeyDown={e => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
            e.preventDefault()
            onSave?.()
          }
        }}
      />
    </div>
  )
}
