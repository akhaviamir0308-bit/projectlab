import { useEffect, useMemo, useState } from 'react'
import type { WorkspaceTab } from './core/types'
import { getTranslations } from './i18n'
import { usePreferences } from './shared/hooks/usePreferences'
import { useProjects } from './shared/hooks/useProjects'
import { Dashboard } from './app/Dashboard'
import { Workspace } from './app/Workspace'
import {
  downloadBlob,
  downloadFullProjectExport,
} from './core/exportService'
import {
  importProjectJson,
  type ProjectImportReport,
} from './core/projectImport'
import { ShortcutsHelp } from './ui/ShortcutsHelp'
import { ProductTour } from './ui/ProductTour'
import { isTourDone, resetTourDone } from './core/tour'
import './styles/global.css'

type Page = 'dashboard' | 'workspace'

export default function App() {
  const { language, theme, toggleLanguage, toggleTheme } = usePreferences()
  const {
    projects,
    storageError,
    memoryMode,
    saveStatus,
    persist,
    create,
    remove,
    retryStorage,
  } = useProjects()

  const [page, setPage] = useState<Page>('dashboard')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [tab, setTab] = useState<WorkspaceTab>('files')
  const [retrying, setRetrying] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showTour, setShowTour] = useState(() => !isTourDone())

  const t = useMemo(() => getTranslations(language), [language])
  const isFa = language === 'fa'
  const activeProject = projects.find(p => p.id === activeId) || null

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      const typing =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      if (e.key === '?' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        setShowShortcuts(true)
      }
      if (e.key === 'Escape') {
        setShowShortcuts(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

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

  const handleImportProject = async (
    file: File,
  ): Promise<
    | { ok: true; report: ProjectImportReport }
    | { ok: false; errorKey: string; report?: ProjectImportReport }
  > => {
    const result = await importProjectJson(file)
    if (!result.ok) {
      return {
        ok: false,
        errorKey: result.errorKey,
        report: result.report,
      }
    }
    const saved = await persist(result.project)
    if (!saved) {
      return { ok: false, errorKey: 'storageError', report: result.report }
    }
    setActiveId(saved.id)
    setTab('files')
    setPage('workspace')
    return { ok: true, report: result.report }
  }

  const handleRetryStorage = async () => {
    setRetrying(true)
    try {
      await retryStorage()
    } finally {
      setRetrying(false)
    }
  }

  const handleExportProjectBackup = (projectId?: string) => {
    const target =
      (projectId && projects.find(p => p.id === projectId)) ||
      activeProject ||
      projects[0]
    if (!target) return
    downloadFullProjectExport(target)
  }

  const handleExportAllBackup = () => {
    if (projects.length === 0) return
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      projects,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const stamp = new Date().toISOString().slice(0, 10)
    downloadBlob(`projectlab-all-backup-${stamp}.json`, blob)
  }

  const showStorageBanner = memoryMode || Boolean(storageError)

  const shortcutsOverlay = (
    <ShortcutsHelp
      open={showShortcuts}
      onClose={() => setShowShortcuts(false)}
      t={t}
      isFa={isFa}
    />
  )

  const tourOverlay = (
    <ProductTour
      open={showTour}
      onClose={() => setShowTour(false)}
      t={t}
      isFa={isFa}
    />
  )

  const startTour = () => {
    resetTourDone()
    setShowTour(true)
  }

  if (page === 'workspace' && activeProject) {
    return (
      <>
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
          memoryMode={memoryMode}
          saveStatus={saveStatus}
          showStorageBanner={showStorageBanner}
          onRetryStorage={handleRetryStorage}
          onExportBackup={() => handleExportProjectBackup(activeProject.id)}
          retrying={retrying}
        />
        {shortcutsOverlay}
        {tourOverlay}
      </>
    )
  }

  return (
    <>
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
        onImportProject={handleImportProject}
        storageError={storageError}
        memoryMode={memoryMode}
        showStorageBanner={showStorageBanner}
        onRetryStorage={handleRetryStorage}
        onExportBackup={handleExportAllBackup}
        retrying={retrying}
        onOpenShortcuts={() => setShowShortcuts(true)}
        onStartTour={startTour}
      />
      {shortcutsOverlay}
        {tourOverlay}
    </>
  )
}
