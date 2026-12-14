import { useMemo, useState } from 'react'
import type { WorkspaceTab } from './core/types'
import { getTranslations } from './i18n'
import { usePreferences } from './shared/hooks/usePreferences'
import { useProjects } from './shared/hooks/useProjects'
import { Dashboard } from './app/Dashboard'
import { Workspace } from './app/Workspace'
import './styles/global.css'

type Page = 'dashboard' | 'workspace'

export default function App() {
  const { language, theme, toggleLanguage, toggleTheme } = usePreferences()
  const { projects, storageError, persist, create, remove } = useProjects()

  const [page, setPage] = useState<Page>('dashboard')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [tab, setTab] = useState<WorkspaceTab>('files')

  const t = useMemo(() => getTranslations(language), [language])
  const isFa = language === 'fa'
  const activeProject = projects.find(p => p.id === activeId) || null

  const handleCreate = async (input: {
    name: string
    description: string
    kind: import('./core/types').ProjectKind
  }) => {
    const saved = await create(input)
    if (saved) {
      setActiveId(saved.id)
      setTab('files')
      setPage('workspace')
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm(isFa ? 'پروژه حذف شود؟' : 'Delete this project?')) return
    const ok = await remove(id)
    if (ok && activeId === id) {
      setActiveId(null)
      setPage('dashboard')
    }
  }

  const handleOpen = (id: string) => {
    setActiveId(id)
    setTab('files')
    setPage('workspace')
  }

  const handleBack = () => {
    setActiveId(null)
    setPage('dashboard')
  }

  if (page === 'workspace' && activeProject) {
    return (
      <Workspace
        project={activeProject}
        tab={tab}
        onTabChange={setTab}
        onBack={handleBack}
        onProjectChange={persist}
        t={t}
        isFa={isFa}
        language={language}
        theme={theme}
        onToggleLanguage={toggleLanguage}
        onToggleTheme={toggleTheme}
        storageError={storageError}
      />
    )
  }

  return (
    <Dashboard
      projects={projects}
      t={t}
      isFa={isFa}
      language={language}
      theme={theme}
      onToggleLanguage={toggleLanguage}
      onToggleTheme={toggleTheme}
      onOpen={handleOpen}
      onCreate={handleCreate}
      onDelete={handleDelete}
    />
  )
}
