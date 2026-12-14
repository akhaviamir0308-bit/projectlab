import { useCallback, useEffect, useState } from 'react'
import type { Project } from '../../core/types'
import {
  listProjects,
  saveProject,
  deleteProject,
  createEmptyProject,
} from '../../core/projectStore'
import type { ProjectKind } from '../../core/types'

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [storageReady, setStorageReady] = useState(false)
  const [storageError, setStorageError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const res = await listProjects()
    if (res.ok === true) {
      setProjects(res.data)
      setStorageError(null)
    } else if (res.ok === false) {
      setStorageError(res.error)
    }
    setStorageReady(true)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const persist = useCallback(async (project: Project): Promise<Project | null> => {
    const res = await saveProject(project)
    if (res.ok === true) {
      setProjects(prev => {
        const others = prev.filter(p => p.id !== res.data.id)
        return [res.data, ...others].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt),
        )
      })
      setStorageError(null)
      return res.data
    }
    if (res.ok === false) setStorageError(res.error)
    return null
  }, [])

  const create = useCallback(
    async (input: { name: string; description?: string; kind?: ProjectKind }) => {
      const p = createEmptyProject(input)
      return persist(p)
    },
    [persist],
  )

  const remove = useCallback(async (id: string) => {
    const res = await deleteProject(id)
    if (res.ok === true) {
      setProjects(prev => prev.filter(p => p.id !== id))
      setStorageError(null)
      return true
    }
    if (res.ok === false) setStorageError(res.error)
    return false
  }, [])

  return {
    projects,
    storageReady,
    storageError,
    setStorageError,
    persist,
    create,
    remove,
    refresh,
  }
}
