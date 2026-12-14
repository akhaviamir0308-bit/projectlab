import { useEffect, useMemo, useState } from 'react'
import { Monitor, Tablet, Smartphone, AlertTriangle, Info, X } from 'lucide-react'
import type { Project } from '../../core/types'
import { QA_KEYS } from '../../core/types'
import type { TranslationKeys } from '../../i18n'
import {
  buildPreview,
  listHtmlPages,
  describePreviewLimits,
} from '../../core/previewService'
import { Button } from '../../ui/Button'

interface Props {
  project: Project
  onProjectChange: (p: Project) => Promise<Project | null>
  t: Record<TranslationKeys, string>
  isFa: boolean
}

type VP = 'desktop' | 'tablet' | 'mobile'

const VP_WIDTH: Record<VP, number> = {
  desktop: 1280,
  tablet: 768,
  mobile: 390,
}

export function PreviewView({ project, onProjectChange, t, isFa }: Props) {
  const pages = useMemo(() => listHtmlPages(project.files), [project.files])
  const [page, setPage] = useState<string>(() => pages[0] || '')
  const [vp, setVp] = useState<VP>('desktop')
  const [previewErrors, setPreviewErrors] = useState<string[]>([])
  const [frameHeight, setFrameHeight] = useState(640)

  // Keep selected page valid when files change
  useEffect(() => {
    if (!pages.length) {
      setPage('')
      return
    }
    if (!page || !pages.includes(page)) {
      setPage(pages[0])
    }
  }, [pages, page])

  const preview = useMemo(
    () => buildPreview(project.files, page || undefined),
    [project.files, page],
  )
  const limits = useMemo(() => describePreviewLimits(project.kind), [project.kind])
  const qaDone = QA_KEYS.filter(k => project.qa[k]).length
  const vpWidth = VP_WIDTH[vp]
  const isReactish = project.kind === 'react-vite' || project.kind === 'needs-backend'
  const hasHonestyNote = preview.capabilities.notes.includes('es-modules-or-react-detected')

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data
      if (!d || d.source !== 'projectlab-preview') return
      if (d.type === 'error') {
        const extra = d.extra as { file?: string; line?: number } | null
        let line = String(d.message || 'error').slice(0, 220)
        if (extra?.file) {
          line += ` (${extra.file}${extra.line ? ':' + extra.line : ''})`
        }
        setPreviewErrors(prev => {
          if (prev.includes(line)) return prev
          return prev.length > 20 ? prev : [...prev, line]
        })
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  useEffect(() => {
    setPreviewErrors([])
  }, [preview.html, page])

  const handleToggleQa = (key: string) => {
    const qa = { ...project.qa, [key]: !project.qa[key] }
    void onProjectChange({ ...project, qa })
  }

  const noEntry = !preview.entry

  return (
    <section>
      <div className="page-title-row">
        <div>
          <div className="eyebrow">{t.tabPreview}</div>
          <h1>{t.previewTitle}</h1>
          <p className="muted">{t.previewSubtitle}</p>
        </div>
      </div>

      {/* 3.1 + 3.7 Honesty / capabilities */}
      <div className="ai-block preview-honesty">
        <h3 className="ai-block-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Info size={16} />
          {t.previewHonestyTitle}
        </h3>
        <p className="ai-hint">{t.previewHonestyBody}</p>
        {(isReactish || hasHonestyNote) && (
          <p className="ai-warn" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <AlertTriangle size={16} />
            {isReactish ? t.previewReactLimited : t.previewModulesLimited}
          </p>
        )}
        <div className="preview-cap-grid">
          <div>
            <strong>{t.previewSupports}</strong>
            <ul className="preview-cap-list">
              {limits.supports.map(k => (
                <li key={k}>{t[`cap_${k}` as TranslationKeys] || k}</li>
              ))}
            </ul>
          </div>
          <div>
            <strong>{t.previewDoesNot}</strong>
            <ul className="preview-cap-list">
              {limits.doesNot.map(k => (
                <li key={k}>{t[`cap_${k}` as TranslationKeys] || k}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 3.3 Page picker */}
      {pages.length > 0 && (
        <div className="preview-toolbar">
          <label className="preview-page-picker">
            <span>{t.previewPage}</span>
            <select
              value={page}
              onChange={e => setPage(e.target.value)}
              aria-label={t.previewPage}
            >
              {pages.map(p => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          {preview.entry && (
            <span className="ai-hint">
              {t.previewEntry}: <code className="issue-path">{preview.entry}</code>
            </span>
          )}
        </div>
      )}

      {/* Viewport */}
      <div className="vp-bar">
        {(
          [
            ['desktop', t.vpDesktop, Monitor],
            ['tablet', t.vpTablet, Tablet],
            ['mobile', t.vpMobile, Smartphone],
          ] as const
        ).map(([id, label, Icon]) => (
          <Button
            key={id}
            variant={vp === id ? 'primary' : 'secondary'}
            onClick={() => setVp(id)}
          >
            <Icon size={16} />
            {label}
          </Button>
        ))}
        <span className="vp-width-label">
          {vpWidth}px · {frameHeight}px
        </span>
        <label className="vp-height-control">
          <span>{t.previewHeight}</span>
          <select
            value={frameHeight}
            onChange={e => setFrameHeight(Number(e.target.value))}
          >
            <option value={480}>480</option>
            <option value={640}>640</option>
            <option value={800}>800</option>
            <option value={960}>960</option>
          </select>
        </label>
      </div>

      {/* Frame or empty */}
      {noEntry ? (
        <div className="ai-block">
          <p className="ai-hint">{t.previewNoEntry}</p>
        </div>
      ) : (
        <div className="preview-frame-wrap">
          <iframe
            title="preview"
            className="preview-frame"
            style={{ width: vpWidth, height: frameHeight, maxWidth: '100%' }}
            sandbox="allow-scripts allow-same-origin"
            srcDoc={preview.html}
          />
        </div>
      )}

      {/* Build-time errors from previewService */}
      {preview.errors.length > 0 && (
        <div className="ai-block" style={{ marginTop: 12 }}>
          <h3 className="ai-block-title">{t.previewBuildIssues}</h3>
          {preview.errors.map((err, i) => (
            <div key={i} className="form-error">
              {formatBuildError(err, t)}
            </div>
          ))}
        </div>
      )}

      {/* Runtime errors */}
      {previewErrors.length > 0 && (
        <div className="ai-block" style={{ marginTop: 12 }}>
          <div className="page-title-row" style={{ marginBottom: 8 }}>
            <h3 className="ai-block-title" style={{ margin: 0 }}>
              {t.previewRuntimeErrors}
            </h3>
            <Button variant="secondary" onClick={() => setPreviewErrors([])}>
              <X size={14} />
              {t.previewClearErrors}
            </Button>
          </div>
          {previewErrors.map((err, i) => (
            <div key={i} className="form-error">
              {err}
            </div>
          ))}
        </div>
      )}

      {/* QA checklist (kept) */}
      <div className="ai-block" style={{ marginTop: 20 }}>
        <h3 className="ai-block-title">{t.qaTitle}</h3>
        <p className="ai-hint">{t.qaSubtitle}</p>
        <div className="qa-progress">
          {t.qaProgress}: {qaDone} / {QA_KEYS.length}
        </div>
        <div className="qa-list">
          {QA_KEYS.map(key => (
            <label key={key} className={`qa-item ${project.qa[key] ? 'done' : ''}`}>
              <input
                type="checkbox"
                checked={Boolean(project.qa[key])}
                onChange={() => handleToggleQa(key)}
              />
              <span>{t[key]}</span>
              <small>{project.qa[key] ? t.qa_done : t.qa_todo}</small>
            </label>
          ))}
        </div>
      </div>
    </section>
  )
}

function formatBuildError(code: string, t: Record<TranslationKeys, string>): string {
  if (code === 'no-entry') return t.previewErrNoEntry
  if (code.startsWith('missing-css:')) {
    return `${t.previewErrMissingCss}: ${code.slice('missing-css:'.length)}`
  }
  if (code.startsWith('missing-js:')) {
    return `${t.previewErrMissingJs}: ${code.slice('missing-js:'.length)}`
  }
  if (code.startsWith('module-script-skipped:')) {
    return `${t.previewErrModuleSkipped}: ${code.slice('module-script-skipped:'.length)}`
  }
  return code
}
