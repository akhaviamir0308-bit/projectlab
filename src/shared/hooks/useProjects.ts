import { useCallback, useEffect, useRef, useState } from 'react'
import type { Project } from '../../core/types'
import {
  listProjects,
  saveProject,
  deleteProject,
  createEmptyProject,
  isMemoryMode,
  getLastStorageError,
  tryResetStorage,
} from '../../core/projectStore'
import { maybeAppendAutoSnapshot } from '../../core/snapshotService'
import type { ProjectKind } from '../../core/types'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [storageReady, setStorageReady] = useState(false)
  const [storageError, setStorageError] = useState<string | null>(null)
  const [memoryMode, setMemoryMode] = useState(false)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const projectsRef = useRef<Project[]>([])
  projectsRef.current = projects

  const clearSavedTimer = () => {
    if (savedTimer.current) {
      clearTimeout(savedTimer.current)
      savedTimer.current = null
    }
  }

  const syncStorageFlags = useCallback(() => {
    setMemoryMode(isMemoryMode())
    const last = getLastStorageError()
    if (isMemoryMode() && last) {
      setStorageError(last)
    } else if (!isMemoryMode()) {
      setStorageError(null)
    }
  }, [])

  const refresh = useCallback(async () => {
    const res = await listProjects()
    if (res.ok === true) {
      setProjects(res.data)
    } else if (res.ok === false) {
      setStorageError(res.error)
    }
    syncStorageFlags()
    setStorageReady(true)
  }, [syncStorageFlags])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    return () => clearSavedTimer()
  }, [])

  const persist = useCallback(async (project: Project): Promise<Project | null> => {
    clearSavedTimer()
    setSaveStatus('saving')

    const previous = projectsRef.current.find(p => p.id === project.id) || null
    const res = await saveProject(project)
    syncStorageFlags()
    if (res.ok !== true) {
      if (res.ok === false) {
        setStorageError(res.error)
        setSaveStatus('error')
      }
      return null
    }

    let saved = res.data
    const autoSnapshots = maybeAppendAutoSnapshot(previous, saved)
    if (autoSnapshots) {
      const withAuto = { ...saved, snapshots: autoSnapshots }
      const autoRes = await saveProject(withAuto)
      if (autoRes.ok === true) {
        saved = autoRes.data
      }
    }

    setProjects(prev => {
      const others = prev.filter(p => p.id !== saved.id)
      return [saved, ...others].sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      )
    })
    if (!isMemoryMode()) setStorageError(null)
    setSaveStatus('saved')
    savedTimer.current = setTimeout(() => setSaveStatus('idle'), 2000)
    return saved
  }, [syncStorageFlags])

  const create = useCallback(
    async (input: { name: string; description?: string; kind?: ProjectKind }) => {
      const p = createEmptyProject(input)
      return persist(p)
    },
    [persist],
  )

  const remove = useCallback(async (id: string) => {
    const res = await deleteProject(id)
    syncStorageFlags()
    if (res.ok === true) {
      setProjects(prev => prev.filter(p => p.id !== id))
      if (!isMemoryMode()) setStorageError(null)
      return true
    }
    if (res.ok === false) setStorageError(res.error)
    return false
  }, [syncStorageFlags])

  const retryStorage = useCallback(async () => {
    const ok = await tryResetStorage()
    if (ok) {
      setStorageError(null)
      setMemoryMode(false)
      await refresh()
      return true
    }
    syncStorageFlags()
    return false
  }, [refresh, syncStorageFlags])

  return {
    projects,
    storageReady,
    storageError,
    setStorageError,
    memoryMode,
    saveStatus,
    persist,
    create,
    remove,
    refresh,
    retryStorage,
  }
}
