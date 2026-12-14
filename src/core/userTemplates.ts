/**
 * User-saved file templates in localStorage — pure helpers + IO boundary.
 */
export interface UserTemplate {
  id: string
  name: string
  defaultName: string
  content: string
  createdAt: string
}

const STORAGE_KEY = 'projectlab.userTemplates.v1'
const MAX_TEMPLATES = 20
const MAX_CONTENT_CHARS = 80_000

export function loadUserTemplates(): UserTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (t): t is UserTemplate =>
          Boolean(t) &&
          typeof t === 'object' &&
          typeof (t as UserTemplate).id === 'string' &&
          typeof (t as UserTemplate).name === 'string' &&
          typeof (t as UserTemplate).content === 'string',
      )
      .slice(0, MAX_TEMPLATES)
  } catch {
    return []
  }
}

export function saveUserTemplates(list: UserTemplate[]): void {
  const trimmed = list.slice(0, MAX_TEMPLATES).map(t => ({
    ...t,
    content: t.content.slice(0, MAX_CONTENT_CHARS),
    name: t.name.slice(0, 80),
    defaultName: t.defaultName.slice(0, 120),
  }))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
}

export function addUserTemplate(input: {
  name: string
  defaultName: string
  content: string
}): UserTemplate[] {
  const list = loadUserTemplates()
  const tpl: UserTemplate = {
    id: `ut-${Date.now().toString(36)}`,
    name: input.name.trim() || 'Template',
    defaultName: input.defaultName.trim() || 'untitled.txt',
    content: input.content,
    createdAt: new Date().toISOString(),
  }
  const next = [tpl, ...list].slice(0, MAX_TEMPLATES)
  saveUserTemplates(next)
  return next
}

export function removeUserTemplate(id: string): UserTemplate[] {
  const next = loadUserTemplates().filter(t => t.id !== id)
  saveUserTemplates(next)
  return next
}
