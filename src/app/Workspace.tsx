import {
  ArrowLeft, FileCode2, Eye, History, Upload, Settings, Languages, Sun, Moon,
} from 'lucide-react'
import type { Project, WorkspaceTab, Language, Theme } from '../core/types'
import type { TranslationKeys } from '../i18n'
import { FilesView } from '../features/files/FilesView'
import { PreviewView } from '../features/preview/PreviewView'
import { VersionsView } from '../features/versions/VersionsView'
import { PublishView } from '../features/publish/PublishView'
import { SettingsView } from '../features/settings/SettingsView'

const TABS: { id: WorkspaceTab; icon: typeof FileCode2; labelKey: TranslationKeys }[] = [
  { id: 'files', icon: FileCode2, labelKey: 'tabFiles' },
  { id: 'preview', icon: Eye, labelKey: 'tabPreview' },
  { id: 'versions', icon: History, labelKey: 'tabVersions' },
  { id: 'publish', icon: Upload, labelKey: 'tabPublish' },
  { id: 'settings', icon: Settings, labelKey: 'tabSettings' },
]

interface WorkspaceProps {
  project: Project
  tab: WorkspaceTab
  onTabChange: (tab: WorkspaceTab) => void
  onBack: () => void
  onProjectChange: (project: Project) => Promise<Project | null>
  t: Record<TranslationKeys, string>
  isFa: boolean
  language: Language
  theme: Theme
  onToggleLanguage: () => void
  onToggleTheme: () => void
  storageError: string | null
}

export function Workspace({
  project,
  tab,
  onTabChange,
  onBack,
  onProjectChange,
  t,
  isFa,
  language,
  theme,
  onToggleLanguage,
  onToggleTheme,
  storageError,
}: WorkspaceProps) {
  const statusLabel =
    project.status === 'active'
      ? t.statusActive
      : project.status === 'archived'
        ? t.statusArchived
        : t.statusCompleted

  const tabLabel = t[TABS.find(x => x.id === tab)?.labelKey || 'tabFiles']

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="text-button" type="button" onClick={onBack}>
          <ArrowLeft size={16} /> {t.backToProjects}
        </button>
        <div className="brand">{t.brand}</div>
        <nav className="nav-list">
          {TABS.map(({ id, icon: Icon, labelKey }) => (
            <button
              key={id}
              type="button"
              className={`nav-item ${tab === id ? 'active' : ''}`}
              onClick={() => onTabChange(id)}
            >
              <Icon size={18} />
              <span>{t[labelKey]}</span>
            </button>
          ))}
        </nav>
        <div className="ai-hint" style={{ padding: '8px 10px' }}>
          <strong>{project.name}</strong>
          <div>
            {t[project.stage]} · {statusLabel}
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            {t.brand}
            <span>/</span>
            <strong>{project.name}</strong>
            <span>/</span>
            <span>{tabLabel}</span>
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

        {storageError && (
          <div className="form-error" style={{ padding: '8px 20px' }}>
            {t.storageError}: {storageError}
          </div>
        )}

        <div className="content">
          {tab === 'files' && (
            <FilesView project={project} onProjectChange={onProjectChange} t={t} isFa={isFa} />
          )}
          {tab === 'preview' && (
            <PreviewView project={project} onProjectChange={onProjectChange} t={t} isFa={isFa} />
          )}
          {tab === 'versions' && (
            <VersionsView project={project} onProjectChange={onProjectChange} t={t} isFa={isFa} />
          )}
          {tab === 'publish' && (
            <PublishView project={project} onProjectChange={onProjectChange} t={t} isFa={isFa} />
          )}
          {tab === 'settings' && (
            <SettingsView project={project} onProjectChange={onProjectChange} t={t} isFa={isFa} />
          )}
        </div>
      </main>
    </div>
  )
}
