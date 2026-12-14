import { useMemo, useState } from 'react'
import {
  FolderKanban, Plus, Trash2, Sparkles, Languages, Sun, Moon, Upload, Search,
} from 'lucide-react'
import type { Project, ProjectKind, ProjectStatus, Language, Theme } from '../core/types'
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
  onOpenShortcuts?: () => void
  onStartTour?: () => void
}

type StatusFilter = 'all' | ProjectStatus
type KindFilter = 'all' | ProjectKind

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
  onOpenShortcuts,
  onStartTour,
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

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects.filter(p => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (kindFilter !== 'all' && p.kind !== kindFilter) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      )
    })
  }, [projects, query, statusFilter, kindFilter])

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
          {onOpenShortcuts && (
            <button type="button" className="text-button" style={{ marginTop: 8 }} onClick={onOpenShortcuts}>
              {t.shortcutsTitle} (?)
            </button>
          )}
          {onStartTour && (
            <button type="button" className="text-button" style={{ marginTop: 6 }} onClick={onStartTour}>
              {t.tourRestart}
            </button>
          )}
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

          {projects.length > 0 && (
            <div className="dashboard-filters">
              <label className="dashboard-search">
                <Search size={16} />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={t.dashboardSearch}
                  aria-label={t.dashboardSearch}
                />
              </label>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as StatusFilter)}
                aria-label={t.status}
              >
                <option value="all">{t.filterAllStatuses}</option>
                <option value="active">{t.statusActive}</option>
                <option value="completed">{t.statusCompleted}</option>
                <option value="archived">{t.statusArchived}</option>
              </select>
              <select
                value={kindFilter}
                onChange={e => setKindFilter(e.target.value as KindFilter)}
                aria-label={t.projectKind}
              >
                <option value="all">{t.filterAllKinds}</option>
                <option value="static">{t.kindStatic}</option>
                <option value="react-vite">{t.kindReact}</option>
                <option value="needs-backend">{t.kindBackend}</option>
              </select>
              <span className="ai-hint">
                {filtered.length} / {projects.length}
              </span>
            </div>
          )}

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
            <EmptyState icon={<FolderKanban size={28} />} title={t.noProjects}>
              <p className="muted" style={{ marginTop: 8 }}>{t.dashboardEmptyHint}</p>
              <div style={{ marginTop: 12 }}>
                <Button variant="primary" onClick={() => setShowCreate(true)}>
                  <Plus size={16} />
                  {t.newProject}
                </Button>
              </div>
            </EmptyState>
          ) : filtered.length === 0 ? (
            <EmptyState title={t.dashboardNoMatches}>
              <p className="muted" style={{ marginTop: 8 }}>{t.dashboardNoMatchesHint}</p>
              <div style={{ marginTop: 12 }}>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery('')
                    setStatusFilter('all')
                    setKindFilter('all')
                  }}
                >
                  {t.dashboardClearFilters}
                </Button>
              </div>
            </EmptyState>
          ) : (
            <div className="card-grid">
              {filtered.map(p => (
                <div key={p.id} className="project-card">
                  <h3>{p.name}</h3>
                  <p className="muted" style={{ margin: 0, minHeight: 40 }}>
                    {p.description || (isFa ? 'بدون توضیح' : 'No description')}
                  </p>
                  <small className="muted">
                    {t[p.stage]} · {t[p.status === 'active' ? 'statusActive' : p.status === 'archived' ? 'statusArchived' : 'statusCompleted']} ·{' '}
                    {p.files.filter(f => f.kind === 'file').length} files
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

          {showCreate && (
            <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
              <div className="modal-card" onClick={e => e.stopPropagation()}>
                <h2>{t.newProject}</h2>
                <div className="settings-form">
                  <label>
                    <span>{t.projectName}</span>
                    <input value={name} onChange={e => setName(e.target.value)} autoFocus />
                  </label>
                  <label>
                    <span>{t.description}</span>
                    <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} />
                  </label>
                  <label>
                    <span>{t.projectKind}</span>
                    <select value={kind} onChange={e => setKind(e.target.value as ProjectKind)}>
                      <option value="static">{t.kindStatic}</option>
                      <option value="react-vite">{t.kindReact}</option>
                      <option value="needs-backend">{t.kindBackend}</option>
                    </select>
                  </label>
                  {formError && <div className="form-error">{formError}</div>}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Button variant="primary" onClick={() => void handleCreate()} disabled={busy}>
                      {t.create}
                    </Button>
                    <Button variant="secondary" onClick={() => setShowCreate(false)}>
                      {t.cancel}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
