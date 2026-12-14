import { useState } from 'react'
import {
  FolderKanban, Plus, Trash2, Sparkles, Languages, Sun, Moon, Upload,
} from 'lucide-react'
import type { Project, ProjectKind, Language, Theme } from '../core/types'
import type { TranslationKeys } from '../i18n'
import type { ProjectImportReport } from '../core/projectImport'
import { rejectReasonKey } from '../core/projectImport'
import { EmptyState } from '../ui/EmptyState'
import { Button } from '../ui/Button'
import { StorageBanner } from '../ui/StorageBanner'

interface DashboardProps {
  projects: Project[]
  t: Record<TranslationKeys, string>
  isFa: boolean
  language: Language
  theme: Theme
  onToggleLanguage: () => void
  onToggleTheme: () => void
  onOpen: (id: string) => void
  onCreate: (input: { name: string; description: string; kind: ProjectKind }) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onImportProject: (
    file: File,
  ) => Promise<
    | { ok: true; report: ProjectImportReport }
    | { ok: false; errorKey: string; report?: ProjectImportReport }
  >
  storageError: string | null
  memoryMode: boolean
  showStorageBanner: boolean
  onRetryStorage: () => void
  onExportBackup: () => void
  retrying: boolean
}

export function Dashboard({
  projects,
  t,
  isFa,
  language,
  theme,
  onToggleLanguage,
  onToggleTheme,
  onOpen,
  onCreate,
  onDelete,
  onImportProject,
  storageError,
  memoryMode,
  showStorageBanner,
  onRetryStorage,
  onExportBackup,
  retrying,
}: DashboardProps) {
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [kind, setKind] = useState<ProjectKind>('static')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [importError, setImportError] = useState('')
  const [importReport, setImportReport] = useState<ProjectImportReport | null>(null)
  const [importing, setImporting] = useState(false)

  const handleCreate = async () => {
    if (!name.trim()) {
      setFormError(isFa ? 'نام الزامی است' : 'Name is required')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      await onCreate({ name: name.trim(), description: description.trim(), kind })
      setShowCreate(false)
      setName('')
      setDescription('')
      setKind('static')
    } finally {
      setBusy(false)
    }
  }

  const handleImportFile = async (list: FileList | null) => {
    if (!list?.[0]) return
    setImportError('')
    setImportReport(null)
    setImporting(true)
    try {
      const result = await onImportProject(list[0])
      if (!result.ok) {
        const key = result.errorKey as TranslationKeys
        setImportError(t[key] || result.errorKey)
        if (result.report) setImportReport(result.report)
        return
      }
      setImportReport(result.report)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">{t.brand}</div>
        <nav className="nav-list">
          <button className="nav-item active" type="button">
            <FolderKanban size={18} />
            <span>{t.projects}</span>
          </button>
        </nav>
        <div className="ai-hint" style={{ padding: '8px 10px' }}>
          <Sparkles size={16} />
          <div style={{ marginTop: 6 }}>{t.versionLabel}</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            {t.brand}
            <span>/</span>
            <strong>{t.projects}</strong>
          </div>
          <div className="top-actions">
            <button className="icon-button" title={t.language} type="button" onClick={onToggleLanguage}>
              <Languages size={18} />
              <span>{language === 'fa' ? 'EN' : 'فا'}</span>
            </button>
            <button className="icon-button" title={t.theme} type="button" onClick={onToggleTheme}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        {showStorageBanner && (
          <StorageBanner
            message={memoryMode ? t.storageMemoryWarning : t.storageError}
            detail={storageError}
            t={t}
            onRetry={onRetryStorage}
            onExportBackup={onExportBackup}
            retrying={retrying}
          />
        )}

        <div className="content">
          <div className="page-title-row">
            <div>
              <div className="eyebrow">{t.brand}</div>
              <h1>{t.projects}</h1>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <label className="secondary-button" style={{ cursor: importing ? 'wait' : 'pointer' }}>
                <Upload size={16} />
                {importing ? '…' : t.importProject}
                <input
                  type="file"
                  accept=".json,application/json"
                  hidden
                  disabled={importing}
                  onChange={e => {
                    void handleImportFile(e.target.files)
                    e.target.value = ''
                  }}
                />
              </label>
              <Button variant="primary" onClick={() => setShowCreate(true)}>
                <Plus size={16} />
                {t.newProject}
              </Button>
            </div>
          </div>

          {importError && <div className="form-error" style={{ marginBottom: 12 }}>{importError}</div>}

          {importReport && (
            <div className="ai-block" style={{ marginBottom: 16 }}>
              <h3 className="ai-block-title">{t.importReportTitle}</h3>
              <p>
                <strong>{t.importAccepted}:</strong> {importReport.acceptedFiles}
                {importReport.rejected.length > 0 && (
                  <>
                    {' · '}
                    <strong>{t.importRejected}:</strong> {importReport.rejected.length}
                  </>
                )}
              </p>
              {importReport.warnings.includes('legacy_format') && (
                <p className="muted">{t.importWarningLegacy}</p>
              )}
              {importReport.warnings.includes('some_files_rejected') && (
                <p className="muted">{t.importWarningPartial}</p>
              )}
              {importReport.rejected.length > 0 && (
                <ul style={{ margin: '8px 0 0', paddingInlineStart: 20, fontSize: '0.9rem' }}>
                  {importReport.rejected.slice(0, 8).map((r, i) => (
                    <li key={i}>
                      {r.path ? <code>{r.path}</code> : '—'}
                      {' — '}
                      {t[rejectReasonKey(r.reason) as TranslationKeys] || r.reason}
                      {r.detail ? ` (${r.detail})` : ''}
                    </li>
                  ))}
                  {importReport.rejected.length > 8 && (
                    <li>… +{importReport.rejected.length - 8}</li>
                  )}
                </ul>
              )}
              <div style={{ marginTop: 8 }}>
                <Button variant="text" onClick={() => setImportReport(null)}>
                  {t.cancel}
                </Button>
              </div>
            </div>
          )}

          {projects.length === 0 ? (
            <EmptyState icon={<FolderKanban size={28} />} title={t.noProjects} />
          ) : (
            <div className="card-grid">
              {projects.map(p => (
                <div key={p.id} className="project-card">
                  <h3>{p.name}</h3>
                  <p className="muted" style={{ margin: 0, minHeight: 40 }}>
                    {p.description || (isFa ? 'بدون توضیح' : 'No description')}
                  </p>
                  <small className="muted">
                    {t[p.stage]} · {p.files.filter(f => f.kind === 'file').length} files
                  </small>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <Button variant="primary" onClick={() => onOpen(p.id)}>
                      {t.open}
                    </Button>
                    <Button
                      variant="danger"
                      title={t.delete}
                      onClick={() => void onDelete(p.id)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {showCreate && (
        <div className="modal-backdrop" onClick={() => !busy && setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{t.newProject}</h2>
            <label>
              <span>{t.projectName}</span>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                autoFocus
                disabled={busy}
              />
            </label>
            <label>
              <span>{t.description}</span>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={2}
                disabled={busy}
              />
            </label>
            <label>
              <span>{t.projectKind}</span>
              <select
                value={kind}
                onChange={e => setKind(e.target.value as ProjectKind)}
                disabled={busy}
              >
                <option value="static">{t.kindStatic}</option>
                <option value="react-vite">{t.kindReact}</option>
                <option value="needs-backend">{t.kindBackend}</option>
              </select>
            </label>
            {formError && <div className="form-error">{formError}</div>}
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => setShowCreate(false)} disabled={busy}>
                {t.cancel}
              </Button>
              <Button variant="primary" onClick={() => void handleCreate()} disabled={busy}>
                {t.create}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
