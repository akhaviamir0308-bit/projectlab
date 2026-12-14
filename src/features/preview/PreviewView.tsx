import { useEffect, useMemo, useState } from 'react'
import { Monitor, Tablet, Smartphone } from 'lucide-react'
import type { Project } from '../../core/types'
import { QA_KEYS } from '../../core/types'
import type { TranslationKeys } from '../../i18n'
import { buildPreview } from '../../core/previewService'
import { Button } from '../../ui/Button'

interface Props {
  project: Project
  onProjectChange: (p: Project) => Promise<Project | null>
  t: Record<TranslationKeys, string>
  isFa: boolean
}

type VP = 'desktop' | 'tablet' | 'mobile'

export function PreviewView({ project, onProjectChange, t }: Props) {
  const [vp, setVp] = useState<VP>('desktop')
  const [previewErrors, setPreviewErrors] = useState<string[]>([])

  const preview = useMemo(() => buildPreview(project.files), [project.files])
  const qaDone = QA_KEYS.filter(k => project.qa[k]).length
  const vpWidth = vp === 'desktop' ? 1280 : vp === 'tablet' ? 768 : 390

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data
      if (!d || d.source !== 'projectlab-preview') return
      if (d.type === 'error') {
        setPreviewErrors(prev =>
          prev.length > 15 ? prev : [...prev, String(d.message).slice(0, 200)],
        )
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  useEffect(() => {
    setPreviewErrors([])
  }, [preview?.html])

  const handleToggleQa = (key: string) => {
    const qa = { ...project.qa, [key]: !project.qa[key] }
    void onProjectChange({ ...project, qa })
  }

  return (
    <section>
      <div className="page-title-row">
        <div>
          <div className="eyebrow">{t.tabPreview}</div>
          <h1>{t.previewTitle}</h1>
          <p className="muted">{t.previewSubtitle}</p>
        </div>
      </div>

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
      </div>

      <div className="preview-frame-wrap">
        <iframe
          title="preview"
          className="preview-frame"
          style={{ width: vpWidth, height: 640, maxWidth: '100%' }}
          sandbox="allow-scripts allow-same-origin"
          srcDoc={preview?.html || ''}
        />
      </div>

      {previewErrors.length > 0 && (
        <div className="ai-block" style={{ marginTop: 12 }}>
          <h3 className="ai-block-title">Runtime</h3>
          {previewErrors.map((err, i) => (
            <div key={i} className="form-error">
              {err}
            </div>
          ))}
        </div>
      )}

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
