import { useState } from 'react'
import { FolderKanban, Plus, Trash2, Sparkles, Languages, Sun, Moon } from 'lucide-react'
import type { Project, ProjectKind, Language, Theme } from '../core/types'
import type { TranslationKeys } from '../i18n'
import { EmptyState } from '../ui/EmptyState'
import { Button } from '../ui/Button'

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
}: DashboardProps) {
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [kind, setKind] = useState<ProjectKind>('static')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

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

        <div className="content">
          <div className="page-title-row">
            <div>
              <div className="eyebrow">{t.brand}</div>
              <h1>{t.projects}</h1>
            </div>
            <Button variant="primary" onClick={() => setShowCreate(true)}>
              <Plus size={16} />
              {t.newProject}
            </Button>
          </div>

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
