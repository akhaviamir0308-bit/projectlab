import { useState } from 'react'
import { Download, Upload, AlertTriangle } from 'lucide-react'
import type { Project } from '../../core/types'
import { QA_KEYS } from '../../core/types'
import type { TranslationKeys } from '../../i18n'
import { buildQualityReport } from '../../core/qualityReport'
import { buildPublishGuide } from '../../core/publishGuide'
import {
  buildProjectZip,
  downloadBlob,
  downloadFullProjectExport,
  safeFilename,
} from '../../core/exportService'
import { Button } from '../../ui/Button'

interface Props {
  project: Project
  onProjectChange: (p: Project) => Promise<Project | null>
  t: Record<TranslationKeys, string>
  isFa: boolean
}

export function PublishView({ project, onProjectChange, t, isFa }: Props) {
  const [saveMessage, setSaveMessage] = useState('')
  const [fileError, setFileError] = useState('')

  const qaDone = QA_KEYS.filter(k => project.qa[k]).length
  const quality = buildQualityReport(project, project.testReport, qaDone)
  const guide = buildPublishGuide(project)

  const toast = (msg: string) => {
    setSaveMessage(msg)
    setTimeout(() => setSaveMessage(''), 2000)
  }

  const handleExportZip = async () => {
    setFileError('')
    const files = project.files.filter(f => f.kind === 'file')
    if (!files.length) {
      setFileError(t.noFilesExport)
      return
    }
    try {
      const blob = await buildProjectZip(files)
      const stamp = new Date().toISOString().slice(0, 10)
      downloadBlob(`${safeFilename(project.name)}-${stamp}.zip`, blob)
      toast(t.exportDone)
    } catch (e) {
      setFileError(String(e))
    }
  }

  /** Full structured JSON: files + snapshots + QA + tests + metadata */
  const handleExportFull = () => {
    downloadFullProjectExport(project)
    toast(t.exportDone)
  }

  const handleMarkPublished = () => {
    void onProjectChange({
      ...project,
      stage: 'published',
      status: 'completed',
    }).then(() => toast(t.markedPublished))
  }

  return (
    <section>
      <div className="page-title-row">
        <div>
          <div className="eyebrow">{t.tabPublish}</div>
          <h1>{t.publishTitle}</h1>
          <p className="muted">{t.publishSubtitle}</p>
        </div>
        {saveMessage && <span className="save-toast">{saveMessage}</span>}
      </div>

      <div className="ai-block">
        <h3 className="ai-block-title">{t.qualityReport}</h3>
        <p>
          <strong>{quality.score}/100</strong>
          {' — '}
          {isFa ? quality.levelLabelFa : quality.levelLabelEn}
        </p>
        {quality.publishBlocked && (
          <p className="ai-warn" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <AlertTriangle size={16} />
            {t.publishBlocked}
          </p>
        )}
        {quality.critical.length > 0 && (
          <p className="ai-hint">
            {isFa ? 'بحرانی: ' : 'Critical: '}
            {quality.critical.join(', ')}
          </p>
        )}
      </div>

      <div className="ai-block">
        <h3 className="ai-block-title">
          {t.publishGuide} ({guide.projectKind})
        </h3>
        <p className="ai-hint">{t.deployNote}</p>
        {guide.platforms.map(p => (
          <div key={p.id} style={{ marginBottom: 12 }}>
            <strong>{isFa ? p.titleFa : p.titleEn}</strong>
            <ol style={{ margin: '6px 0', paddingInlineStart: 22, lineHeight: 1.7 }}>
              {(isFa ? p.stepsFa : p.stepsEn).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </div>
        ))}
        <ul style={{ paddingInlineStart: 22 }}>
          {(isFa ? guide.notesFa : guide.notesEn).map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      </div>

      <div className="ai-block">
        <div className="files-toolbar">
          <Button variant="primary" onClick={() => void handleExportZip()}>
            <Download size={16} />
            {t.exportZip}
          </Button>
          <Button variant="secondary" onClick={handleExportFull}>
            <Download size={16} />
            {t.exportFullProject}
          </Button>
          <Button variant="secondary" onClick={handleMarkPublished}>
            <Upload size={16} />
            {t.markPublished}
          </Button>
        </div>
        {fileError && <div className="form-error">{fileError}</div>}
      </div>
    </section>
  )
}
