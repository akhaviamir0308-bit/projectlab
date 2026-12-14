import { useState } from 'react'
import {
  Download,
  Upload,
  AlertTriangle,
  FlaskConical,
  CheckCircle2,
  Circle,
  History,
} from 'lucide-react'
import type { Project } from '../../core/types'
import { QA_KEYS } from '../../core/types'
import type { TranslationKeys } from '../../i18n'
import { buildQualityReport } from '../../core/qualityReport'
import { buildPublishGuide } from '../../core/publishGuide'
import { runProjectTests } from '../../core/projectTests'
import {
  createSnapshot,
  pruneAutoSnapshots,
} from '../../core/snapshotService'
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
  const [runningTests, setRunningTests] = useState(false)

  const qaDone = QA_KEYS.filter(k => project.qa[k]).length
  const quality = buildQualityReport(project, project.testReport, qaDone)
  const guide = buildPublishGuide(project)
  const hasTests = Boolean(project.testReport?.checks?.length)
  const hasSnapshot = (project.snapshots?.length || 0) > 0
  const testsPassed =
    hasTests && (project.testReport?.checks.every(c => c.ok) ?? false)

  const toast = (msg: string) => {
    setSaveMessage(msg)
    setTimeout(() => setSaveMessage(''), 2200)
  }

  const handleRunTests = () => {
    setRunningTests(true)
    try {
      const report = runProjectTests(project)
      void onProjectChange({ ...project, testReport: report }).then(() => {
        toast(t.testsRan)
        setRunningTests(false)
      })
    } catch {
      setRunningTests(false)
    }
  }

  const handleToggleQa = (key: string) => {
    const qa = { ...project.qa, [key]: !project.qa[key] }
    void onProjectChange({ ...project, qa })
  }

  const handleQuickSnapshot = () => {
    const label = isFa ? 'قبل از انتشار' : 'Before publish'
    const snap = createSnapshot(project, label, '')
    const snapshots = pruneAutoSnapshots([snap, ...project.snapshots])
    void onProjectChange({ ...project, snapshots }).then(() => toast(t.saved))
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

  const handleExportFull = () => {
    downloadFullProjectExport(project)
    toast(t.exportDone)
  }

  const handleMarkPublished = () => {
    if (quality.publishBlocked) {
      toast(t.publishBlocked)
      return
    }
    void onProjectChange({
      ...project,
      stage: 'published',
      status: 'completed',
    }).then(() => toast(t.markedPublished))
  }

  const flowSteps = [
    {
      id: 'tests',
      done: hasTests,
      label: t.flowStepTests,
    },
    {
      id: 'score',
      done: hasTests && !quality.publishBlocked,
      label: t.flowStepScore,
    },
    {
      id: 'qa',
      done: qaDone >= QA_KEYS.length,
      label: t.flowStepQa,
    },
    {
      id: 'snapshot',
      done: hasSnapshot,
      label: t.flowStepSnapshot,
    },
    {
      id: 'export',
      done: false,
      label: t.flowStepExport,
    },
  ]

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

      {/* Unified readiness flow */}
      <div className="ai-block">
        <h3 className="ai-block-title">{t.readinessFlow}</h3>
        <p className="ai-hint">{t.readinessFlowHint}</p>
        <div className="publish-flow-steps">
          {flowSteps.map((s, i) => (
            <div key={s.id} className={`publish-flow-step ${s.done ? 'done' : ''}`}>
              {s.done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
              <span>
                {i + 1}. {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 1. Tests */}
      <div className="ai-block">
        <div className="page-title-row" style={{ marginBottom: 12 }}>
          <h3 className="ai-block-title" style={{ margin: 0 }}>
            {t.testsTitle}
          </h3>
          <Button variant="primary" onClick={handleRunTests} disabled={runningTests}>
            <FlaskConical size={16} />
            {runningTests ? t.runningTests : t.runTests}
          </Button>
        </div>
        {!hasTests ? (
          <p className="ai-hint">{t.noTestsYet}</p>
        ) : (
          <div className="qa-list">
            {project.testReport!.checks.map(c => (
              <div
                key={c.id}
                className={`qa-item ${c.ok ? 'done' : c.severity === 'critical' ? 'critical' : ''}`}
              >
                <span>{c.ok ? 'OK' : '!'}</span>
                <span>{t[c.labelKey as TranslationKeys] || c.labelKey}</span>
                <small>
                  {t[c.detail as TranslationKeys] || c.detail}
                  {' · '}
                  {c.ok ? t.testPass : t.testFail}
                  {c.paths && c.paths.length > 0 && (
                    <>
                      {' · '}
                      <code className="issue-path">{c.paths.join(', ')}</code>
                    </>
                  )}
                </small>
              </div>
            ))}
          </div>
        )}
        {hasTests && (
          <p className="ai-hint" style={{ marginTop: 8 }}>
            {testsPassed ? t.testsAllPass : t.testsHasFails}
            {project.testReport?.ranAt && (
              <>
                {' · '}
                {new Date(project.testReport.ranAt).toLocaleString(isFa ? 'fa-IR' : 'en-US')}
              </>
            )}
          </p>
        )}
      </div>

      {/* 2. Quality score + actionable issues */}
      <div className="ai-block">
        <h3 className="ai-block-title">{t.qualityReport}</h3>
        <p>
          <strong className={`quality-score quality-${quality.level}`}>
            {quality.score}/100
          </strong>
          {' — '}
          {isFa ? quality.levelLabelFa : quality.levelLabelEn}
        </p>
        {quality.publishBlocked && (
          <p className="ai-warn" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <AlertTriangle size={16} />
            {t.publishBlocked}
          </p>
        )}
        {quality.issues.length > 0 && (
          <div className="qa-list" style={{ marginTop: 10 }}>
            {quality.issues.map(issue => (
              <div
                key={issue.id}
                className={`qa-item ${issue.severity === 'critical' ? 'critical' : ''}`}
              >
                <span>{issue.severity === 'critical' ? '!' : '?'}</span>
                <span>
                  {issue.severity === 'critical' ? t.issueCritical : t.issueWarning}
                  {': '}
                  {t[issue.labelKey as TranslationKeys] || issue.labelKey}
                </span>
                <small>
                  {t[issue.detail as TranslationKeys] || issue.detail}
                  {issue.paths.length > 0 && (
                    <>
                      {' · '}
                      <code className="issue-path">{issue.paths.join(', ')}</code>
                    </>
                  )}
                </small>
              </div>
            ))}
          </div>
        )}
        {quality.issues.length === 0 && hasTests && (
          <p className="ai-hint">{t.noQualityIssues}</p>
        )}
      </div>

      {/* 3. QA checklist in publish flow */}
      <div className="ai-block">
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

      {/* 4. Snapshot before export */}
      <div className="ai-block">
        <h3 className="ai-block-title">{t.flowStepSnapshot}</h3>
        <p className="ai-hint">{t.snapshotBeforePublishHint}</p>
        <div className="files-toolbar">
          <Button variant="secondary" onClick={handleQuickSnapshot}>
            <History size={16} />
            {t.createSnapshotBeforePublish}
          </Button>
          {hasSnapshot && (
            <span className="ai-hint">
              {t.snapshotsCount}: {project.snapshots.length}
            </span>
          )}
        </div>
      </div>

      {/* 5. Export + mark published */}
      <div className="ai-block">
        <h3 className="ai-block-title">{t.flowStepExport}</h3>
        <div className="files-toolbar">
          <Button variant="primary" onClick={() => void handleExportZip()}>
            <Download size={16} />
            {t.exportZip}
          </Button>
          <Button variant="secondary" onClick={handleExportFull}>
            <Download size={16} />
            {t.exportFullProject}
          </Button>
          <Button
            variant="secondary"
            onClick={handleMarkPublished}
            disabled={quality.publishBlocked}
            title={quality.publishBlocked ? t.publishBlocked : undefined}
          >
            <Upload size={16} />
            {t.markPublished}
          </Button>
        </div>
        {fileError && <div className="form-error">{fileError}</div>}
      </div>

      {/* 6. Publish guide */}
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
    </section>
  )
}
