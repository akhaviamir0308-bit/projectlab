import { useState } from 'react'
import { FlaskConical, History, RotateCcw, Trash2, BookmarkPlus } from 'lucide-react'
import type { Project, Snapshot } from '../../core/types'
import type { TranslationKeys } from '../../i18n'
import { runProjectTests } from '../../core/projectTests'
import {
  createSnapshot,
  restoreSnapshot,
  deleteSnapshot as removeSnap,
  isAutoSnapshot,
  promoteAutoSnapshot,
  pruneAutoSnapshots,
} from '../../core/snapshotService'
import { Button } from '../../ui/Button'

interface Props {
  project: Project
  onProjectChange: (p: Project) => Promise<Project | null>
  t: Record<TranslationKeys, string>
  isFa: boolean
}

export function VersionsView({ project, onProjectChange, t, isFa }: Props) {
  const [snapLabel, setSnapLabel] = useState('')
  const [snapNote, setSnapNote] = useState('')
  const [saveMessage, setSaveMessage] = useState('')

  const toast = (msg: string) => {
    setSaveMessage(msg)
    setTimeout(() => setSaveMessage(''), 2000)
  }

  const handleRunTests = () => {
    const report = runProjectTests(project)
    void onProjectChange({ ...project, testReport: report }).then(() => toast(t.saved))
  }

  const handleCreateSnap = () => {
    const snap = createSnapshot(project, snapLabel, snapNote)
    const snapshots = pruneAutoSnapshots([snap, ...project.snapshots])
    void onProjectChange({
      ...project,
      snapshots,
    }).then(() => {
      setSnapLabel('')
      setSnapNote('')
      toast(t.saved)
    })
  }

  const handleRestore = (snap: Snapshot) => {
    if (!window.confirm(t.confirmRestore)) return
    const fields = restoreSnapshot(project, snap)
    void onProjectChange({ ...project, ...fields }).then(() => toast(t.saved))
  }

  const handleDeleteSnap = (id: string) => {
    if (!window.confirm(t.confirmDeleteSnapshot)) return
    void onProjectChange({
      ...project,
      snapshots: removeSnap(project.snapshots, id),
    })
  }

  const handlePromote = (snap: Snapshot) => {
    const label =
      window.prompt(t.promoteAutoPrompt, isFa ? 'نسخه دستی' : 'Manual snapshot') || ''
    if (!label.trim()) return
    void onProjectChange({
      ...project,
      snapshots: promoteAutoSnapshot(project.snapshots, snap.id, label.trim()),
    }).then(() => toast(t.saved))
  }

  return (
    <section>
      <div className="page-title-row">
        <div>
          <div className="eyebrow">{t.tabVersions}</div>
          <h1>{t.versionsTitle}</h1>
          <p className="muted">{t.versionsSubtitle}</p>
        </div>
        {saveMessage && <span className="save-toast">{saveMessage}</span>}
      </div>

      <div className="ai-block">
        <div className="page-title-row" style={{ marginBottom: 12 }}>
          <h3 className="ai-block-title" style={{ margin: 0 }}>
            {t.testsTitle}
          </h3>
          <Button variant="primary" onClick={handleRunTests}>
            <FlaskConical size={16} />
            {t.runTests}
          </Button>
        </div>
        {!project.testReport?.checks?.length ? (
          <p className="ai-hint">{t.noTestsYet}</p>
        ) : (
          <div className="qa-list">
            {project.testReport.checks.map(c => (
              <div key={c.id} className={`qa-item ${c.ok ? 'done' : ''}`}>
                <span>{c.ok ? 'OK' : '!'}</span>
                <span>{t[c.labelKey as TranslationKeys] || c.labelKey}</span>
                <small>
                  {t[c.detail as TranslationKeys] || c.detail}
                  {' · '}
                  {c.ok ? t.testPass : t.testFail}
                </small>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="ai-block">
        <h3 className="ai-block-title">{t.createSnapshot}</h3>
        <div className="settings-form">
          <label>
            <span>{t.snapshotLabel}</span>
            <input
              value={snapLabel}
              onChange={e => setSnapLabel(e.target.value)}
              placeholder={t.snapshotLabelPh}
            />
          </label>
          <label>
            <span>{t.snapshotNote}</span>
            <input value={snapNote} onChange={e => setSnapNote(e.target.value)} />
          </label>
          <Button variant="primary" onClick={handleCreateSnap}>
            <History size={16} />
            {t.createSnapshot}
          </Button>
        </div>
      </div>

      <div className="ai-block">
        <h3 className="ai-block-title">{t.snapshotsList}</h3>
        {project.snapshots.length === 0 ? (
          <p className="ai-hint">{t.noSnapshots}</p>
        ) : (
          <div className="snap-list">
            {project.snapshots.map(snap => {
              const auto = isAutoSnapshot(snap)
              return (
                <div key={snap.id} className="snap-card">
                  <div>
                    <strong>
                      {auto ? t.autoSnapshotLabel : snap.label}
                      {auto && (
                        <span className="save-status save-status-saving" style={{ marginInlineStart: 8 }}>
                          auto
                        </span>
                      )}
                    </strong>
                    <p className="ai-hint" style={{ margin: '4px 0' }}>
                      {new Date(snap.createdAt).toLocaleString(isFa ? 'fa-IR' : 'en-US')}
                      {' · '}
                      {t[snap.stage]}
                      {' · '}
                      {snap.files.length} files
                    </p>
                    {snap.note && snap.note !== 'auto' && (
                      <p style={{ margin: 0, fontSize: 13 }}>{snap.note}</p>
                    )}
                  </div>
                  <div className="snap-actions">
                    {auto && (
                      <Button
                        variant="secondary"
                        onClick={() => handlePromote(snap)}
                        title={t.promoteAuto}
                      >
                        <BookmarkPlus size={14} />
                        {t.promoteAuto}
                      </Button>
                    )}
                    <Button variant="secondary" onClick={() => handleRestore(snap)}>
                      <RotateCcw size={14} />
                      {t.restoreSnapshot}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => handleDeleteSnap(snap.id)}
                      title={t.deleteSnapshot}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
