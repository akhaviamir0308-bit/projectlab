/**
 * Project persistence via IndexedDB (idb-keyval).
 * Falls back to in-memory if IDB is unavailable (e.g. private mode edge cases).
 */
import { get, set, del } from 'idb-keyval'
import type { Project, ProjectKind, ProjectStage, ProjectStatus } from './types'
import { uid } from './uid'

const PREFIX = 'pl:project:'
const INDEX_KEY = 'pl:index'

type StoreResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string }

/** In-memory fallback when IDB fails */
const memory = new Map<string, Project>()
let useMemory = false
let lastStorageError: string | null = null

export function isMemoryMode(): boolean {
  return useMemory
}

export function getLastStorageError(): string | null {
  return lastStorageError
}

/**
 * Try to leave memory mode and use IndexedDB again.
 * Returns true if IDB appears usable.
 */
export async function tryResetStorage(): Promise<boolean> {
  try {
    const probeKey = 'pl:probe'
    await set(probeKey, Date.now())
    await del(probeKey)
    useMemory = false
    lastStorageError = null
    return true
  } catch (e) {
    useMemory = true
    lastStorageError = String(e)
    return false
  }
}

async function safeGet<T>(key: string): Promise<T | undefined> {
  if (useMemory) return memory.get(key) as T | undefined
  try {
    return await get<T>(key)
  } catch (e) {
    useMemory = true
    lastStorageError = String(e)
    return memory.get(key) as T | undefined
  }
}

async function safeSet(key: string, value: Project): Promise<void> {
  if (useMemory) {
    memory.set(key, value)
    return
  }
  try {
    await set(key, value)
  } catch (e) {
    useMemory = true
    lastStorageError = String(e)
    memory.set(key, value)
  }
}

async function safeDel(key: string): Promise<void> {
  if (useMemory) {
    memory.delete(key)
    return
  }
  try {
    await del(key)
  } catch (e) {
    useMemory = true
    lastStorageError = String(e)
    memory.delete(key)
  }
}

async function readIndex(): Promise<string[]> {
  if (useMemory) return [...memory.keys()].map(k => k.replace(PREFIX, ''))
  try {
    const idx = await get<string[]>(INDEX_KEY)
    return idx || []
  } catch (e) {
    useMemory = true
    lastStorageError = String(e)
    return [...memory.keys()].map(k => k.replace(PREFIX, ''))
  }
}

async function writeIndex(ids: string[]): Promise<void> {
  if (useMemory) return
  try {
    await set(INDEX_KEY, ids)
  } catch (e) {
    useMemory = true
    lastStorageError = String(e)
  }
}

export function createEmptyProject(input: {
  name: string
  description?: string
  kind?: ProjectKind
}): Project {
  const now = new Date().toISOString()
  return {
    id: uid('proj'),
    name: input.name.trim() || 'Untitled',
    description: (input.description || '').trim(),
    kind: input.kind || 'static',
    stage: 'development' as ProjectStage,
    status: 'active' as ProjectStatus,
    files: [],
    snapshots: [],
    qa: {},
    createdAt: now,
    updatedAt: now,
  }
}

export async function listProjects(): Promise<StoreResult<Project[]>> {
  try {
    const ids = await readIndex()
    const projects: Project[] = []
    for (const id of ids) {
      const p = await safeGet<Project>(PREFIX + id)
      if (p) projects.push(p)
    }
    projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    return { ok: true, data: projects }
  } catch (e) {
    lastStorageError = String(e)
    return { ok: false, error: String(e) }
  }
}

export async function getProject(id: string): Promise<StoreResult<Project | null>> {
  try {
    const p = await safeGet<Project>(PREFIX + id)
    return { ok: true, data: p || null }
  } catch (e) {
    lastStorageError = String(e)
    return { ok: false, error: String(e) }
  }
}

export async function saveProject(project: Project): Promise<StoreResult<Project>> {
  try {
    const updated = { ...project, updatedAt: new Date().toISOString() }
    await safeSet(PREFIX + updated.id, updated)
    const ids = await readIndex()
    if (!ids.includes(updated.id)) {
      ids.push(updated.id)
      await writeIndex(ids)
    }
    // If we fell back mid-write, still return ok (data is in memory)
    // but caller can check isMemoryMode()
    return { ok: true, data: updated }
  } catch (e) {
    lastStorageError = String(e)
    return { ok: false, error: String(e) }
  }
}

export async function deleteProject(id: string): Promise<StoreResult<true>> {
  try {
    await safeDel(PREFIX + id)
    const ids = (await readIndex()).filter(x => x !== id)
    await writeIndex(ids)
    return { ok: true, data: true }
  } catch (e) {
    lastStorageError = String(e)
    return { ok: false, error: String(e) }
  }
}

export async function updateProject(
  id: string,
  patch: Partial<Project>,
): Promise<StoreResult<Project>> {
  const current = await getProject(id)
  if (!current.ok) return current
  if (!current.data) return { ok: false, error: 'Project not found' }
  const next: Project = {
    ...current.data,
    ...patch,
    id: current.data.id, // never change id
    updatedAt: new Date().toISOString(),
  }
  return saveProject(next)
}
