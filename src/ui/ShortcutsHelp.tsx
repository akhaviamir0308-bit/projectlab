import { X } from 'lucide-react'
import type { TranslationKeys } from '../i18n'
import { Button } from './Button'

interface Props {
  open: boolean
  onClose: () => void
  t: Record<TranslationKeys, string>
  isFa: boolean
}

const ROWS: { keys: string; labelKey: TranslationKeys }[] = [
  { keys: 'Ctrl/Cmd + S', labelKey: 'sc_save' },
  { keys: 'Ctrl/Cmd + F', labelKey: 'sc_find' },
  { keys: 'Ctrl/Cmd + H', labelKey: 'sc_replace' },
  { keys: '?', labelKey: 'sc_help' },
  { keys: 'Esc', labelKey: 'sc_close' },
]

export function ShortcutsHelp({ open, onClose, t }: Props) {
  if (!open) return null
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="page-title-row" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>{t.shortcutsTitle}</h2>
          <Button variant="text" onClick={onClose} title={t.cancel}>
            <X size={18} />
          </Button>
        </div>
        <p className="muted">{t.shortcutsSubtitle}</p>
        <table className="shortcuts-table">
          <tbody>
            {ROWS.map(row => (
              <tr key={row.keys}>
                <td>
                  <kbd>{row.keys}</kbd>
                </td>
                <td>{t[row.labelKey]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
