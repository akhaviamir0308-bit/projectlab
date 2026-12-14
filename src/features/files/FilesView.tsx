import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FilePlus2, FolderPlus, Upload, Trash2, FileText, Search, Pencil,
} from 'lucide-react'
import type { Project, ProjectFile, Theme } from '../../core/types'
import type { TranslationKeys } from '../../i18n'
import {
  normalizePath,
  canCreatePath,
  resolveUnderFolder,
  renamePathInFiles,
} from '../../core/pathValidation'
import { uid } from '../../core/uid'
import { buildStarterFiles } from '../../core/seedStarter'
import {
  importZipFiles,
  mergeImportedFiles,
  replaceWithImportedFiles,
  zipRejectReasonKey,
  type ZipImportReport,
} from '../../core/zipImport'
import { buildControlDocs, mergeControlDocs } from '../../core/controlDocs'
import {
  computeLimitsUsage,
  formatBytes,
  wouldExceedLimits,
} from '../../core/limitsUsage'
import {
  searchProjectFiles,
  type SearchHit,
} from '../../core/projectSearch'
import { EmptyState } from '../../ui/EmptyState'
import { Button } from '../../ui/Button'
import { CodeEditor } from './CodeEditor'
import { loadOpenTabPaths, saveOpenTabPaths } from './tabPersistence'
import {
  FILE_TEMPLATES,
  templateById,
  type FileTemplateId,
} from './fileTemplates'
import {
  loadUserTemplates,
  addUserTemplate,
  removeUserTemplate,
  type UserTemplate,
} from '../../core/userTemplates'

const AUTO_SAVE_MS = 500

interface Props {
  project: Project
  onProjectChange: (p: Project) => Promise<Project | null>
  t: Record<TranslationKeys, string>
  isFa: boolean
  theme: Theme
}

export function FilesView({ project, onProjectChange, t, isFa, theme }: Props) {
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null)
  const [openTabIds, setOpenTabIds] = useState<string[]>([])
  const [editorContent, setEditorContent] = useState('')
  const [editorDirty, setEditorDirty] = useState(false)
  const [newPath, setNewPath] = useState('')
  const [currentFolder, setCurrentFolder] = useState('')
  const [fileSearch, setFileSearch] = useState('')
  const [fileError, setFileError] = useState('')
  const [saveMessage, setSaveMessage] = useState('')
  const [contentQuery, setContentQuery] = useState('')
  const [contentHits, setContentHits] = useState<SearchHit[]>([])
  const [showContentSearch, setShowContentSearch] = useState(false)
  const [fileTemplate, setFileTemplate] = useState<FileTemplateId>('blank')
  const [userTemplates, setUserTemplates] = useState<UserTemplate[]>(() => loadUserTemplates())
  const [userTemplateId, setUserTemplateId] = useState<string>('')
  const [zipMode, setZipMode] = useState<'merge' | 'replace'>('merge')
  const [zipReport, setZipReport] = useState<ZipImportReport | null>(null)
  const tabsHydrated = useRef<string | null>(null)

  const files = project.files || []
  const usage = computeLimitsUsage(files)
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const editorContentRef = useRef(editorContent)
  const selectedFileIdRef = useRef(selectedFileId)
  const projectRef = useRef(project)

  editorContentRef.current = editorContent
  selectedFileIdRef.current = selectedFileId
  projectRef.current = project

  // Restore open tabs once per project id
  useEffect(() => {
    if (tabsHydrated.current === project.id) return
    tabsHydrated.current = project.id
    const list = project.files || []
    const paths = loadOpenTabPaths(project.id)
    if (!paths.length) {
      setOpenTabIds([])
      setSelectedFileId(null)
      setEditorContent('')
      setEditorDirty(false)
      return
    }
    const byPath = new Map(list.map(f => [f.path, f]))
    const ids: string[] = []
    for (const p of paths) {
      const f = byPath.get(p)
      if (f && f.kind === 'file') ids.push(f.id)
    }
    setOpenTabIds(ids)
    if (ids[0]) {
      const f = list.find(x => x.id === ids[0])
      setSelectedFileId(ids[0])
      setEditorContent(f?.content || '')
      setEditorDirty(false)
    } else {
      setSelectedFileId(null)
      setEditorContent('')
      setEditorDirty(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id])

  // Persist open tabs (by path)
  useEffect(() => {
    if (tabsHydrated.current !== project.id) return
    const paths = openTabIds
      .map(id => files.find(f => f.id === id)?.path)
      .filter((p): p is string => Boolean(p))
    saveOpenTabPaths(project.id, paths)
  }, [openTabIds, files, project.id])

  const toast = (msg: string) => {
    setSaveMessage(msg)
    setTimeout(() => setSaveMessage(''), 2000)
  }

  const clearAutoSaveTimer = () => {
    if (autoSaveTimer.current) {
      clearTimeout(autoSaveTimer.current)
      autoSaveTimer.current = null
    }
  }

  const persistEditorContent = useCallback(async () => {
    const fileId = selectedFileIdRef.current
    if (!fileId) return
    const content = editorContentRef.current
    const current = projectRef.current
    const target = (current.files || []).find(f => f.id === fileId)
    if (target) {
      const exceed = wouldExceedLimits(current.files || [], target.path, content)
      if (exceed === 'file_too_large') {
        setFileError(t.limitsFileTooLarge)
        return
      }
      if (exceed === 'total_too_large') {
        setFileError(t.limitsAtSize)
        return
      }
    }
    const next = (current.files || []).map(f =>
      f.id === fileId
        ? { ...f, content, updatedAt: new Date().toISOString() }
        : f,
    )
    const saved = await onProjectChange({ ...current, files: next })
    if (saved) {
      setEditorDirty(false)
      setFileError('')
    }
  }, [onProjectChange, t.limitsAtSize, t.limitsFileTooLarge])

  // Auto-save with debounce after editor changes
  useEffect(() => {
    if (!editorDirty || !selectedFileId) return
    clearAutoSaveTimer()
    autoSaveTimer.current = setTimeout(() => {
      void persistEditorContent()
    }, AUTO_SAVE_MS)
    return clearAutoSaveTimer
  }, [editorContent, editorDirty, selectedFileId, persistEditorContent])

  // Flush pending auto-save on unmount
  useEffect(() => {
    return () => {
      clearAutoSaveTimer()
    }
  }, [])

  const handleCreateFile = (kind: 'file' | 'folder') => {
    setFileError('')
    let defaultName = ''
    let initialContent: string | undefined
    if (kind === 'file') {
      if (userTemplateId) {
        const ut = userTemplates.find(x => x.id === userTemplateId)
        defaultName = ut?.defaultName || 'untitled.txt'
        initialContent = ut?.content || ''
      } else {
        const tpl = templateById(fileTemplate)
        defaultName = tpl.defaultName
        initialContent = tpl.content
      }
    }
    const nameOrPath = newPath.trim() || defaultName
    const resolved = resolveUnderFolder(nameOrPath, currentFolder)
    const check = canCreatePath(resolved, kind, files)
    if (check.ok === false) {
      setFileError(t[check.errorKey])
      return
    }
    const path = normalizePath(resolved)
    if (kind === 'file') {
      const exceed = wouldExceedLimits(files, path, initialContent || '')
      if (exceed === 'too_many_files') {
        setFileError(t.limitsAtFiles)
        return
      }
      if (exceed === 'total_too_large' || exceed === 'file_too_large') {
        setFileError(t.limitsAtSize)
        return
      }
    }
    const now = new Date().toISOString()
    const entry: ProjectFile = {
      id: uid('file'),
      path,
      kind,
      content: initialContent,
      updatedAt: now,
    }
    const next = [...files, entry].sort((a, b) => a.path.localeCompare(b.path))
    void onProjectChange({ ...project, files: next }).then(() => {
      setNewPath('')
      if (kind === 'file') {
        setOpenTabIds(prev => (prev.includes(entry.id) ? prev : [...prev, entry.id]))
        setSelectedFileId(entry.id)
        setEditorContent(initialContent || '')
        setEditorDirty(false)
      }
    })
  }

  const handleRename = (f: ProjectFile) => {
    const nextPath = window.prompt(t.renamePrompt, f.path)
    if (nextPath == null) return
    const renamed = renamePathInFiles(files, f.path, nextPath)
    if (!renamed) {
      setFileError(t.renameFailed)
      return
    }
    void onProjectChange({ ...project, files: renamed }).then(() => {
      toast(t.saved)
      if (selectedFileId === f.id) {
        const updated = renamed.find(x => x.id === f.id)
        if (updated && updated.kind === 'file') {
          setEditorContent(updated.content || '')
        }
      }
    })
  }

  const openFileInTab = (f: ProjectFile) => {
    if (f.kind === 'folder') return
    setOpenTabIds(prev => (prev.includes(f.id) ? prev : [...prev, f.id]))
    setSelectedFileId(f.id)
    setEditorContent(f.content || '')
    setEditorDirty(false)
    const parent = f.path.includes('/') ? f.path.split('/').slice(0, -1).join('/') : ''
    setCurrentFolder(parent)
  }

  const handleSelectFile = (f: ProjectFile) => {
    if (f.kind === 'folder') {
      setCurrentFolder(f.path)
      setNewPath(f.path + '/')
      return
    }
    if (editorDirty && f.id !== selectedFileId) {
      clearAutoSaveTimer()
      void persistEditorContent()
    }
    openFileInTab(f)
  }

  const handleCloseTab = (id: string) => {
    if (editorDirty && id === selectedFileId) {
      clearAutoSaveTimer()
      void persistEditorContent()
    }
    setOpenTabIds(prev => {
      const next = prev.filter(x => x !== id)
      if (selectedFileId === id) {
        const fallbackId = next[next.length - 1] || null
        setSelectedFileId(fallbackId)
        if (fallbackId) {
          const f = files.find(x => x.id === fallbackId)
          setEditorContent(f?.content || '')
        } else {
          setEditorContent('')
        }
        setEditorDirty(false)
      }
      return next
    })
  }

  const handleSaveFile = () => {
    if (!selectedFileId) return
    clearAutoSaveTimer()
    void persistEditorContent().then(() => {
      toast(t.saved)
    })
  }

  const handleDeleteFile = (id: string) => {
    if (!window.confirm(t.confirmDeleteFile)) return
    const next = files.filter(f => f.id !== id)
    setOpenTabIds(prev => prev.filter(x => x !== id))
    if (selectedFileId === id) {
      setSelectedFileId(null)
      setEditorContent('')
      setEditorDirty(false)
    }
    void onProjectChange({ ...project, files: next })
  }

  const handleSeed = () => {
    if (files.length > 0 && !window.confirm(isFa ? 'فایل‌های starter اضافه شوند؟' : 'Add starter files?')) return
    const starters = buildStarterFiles()
    const existingPaths = new Set(files.map(f => f.path))
    const merged = [
      ...files,
      ...starters.filter(s => !existingPaths.has(s.path)),
    ].sort((a, b) => a.path.localeCompare(b.path))
    void onProjectChange({ ...project, files: merged }).then(() => toast(t.saved))
  }

  const handleControlDocs = () => {
    const docs = buildControlDocs(project)
    const next = mergeControlDocs(files, docs)
    void onProjectChange({ ...project, files: next }).then(() => toast(t.saved))
  }

  const handleImportZip = async (list: FileList | null) => {
    if (!list?.[0]) return
    setFileError('')
    setZipReport(null)
    const result = await importZipFiles(list[0])
    if (result.ok === false) {
      const key = result.errorKey as TranslationKeys
      setFileError(t[key] || result.errorKey)
      if (result.report) setZipReport(result.report)
      return
    }
    const next =
      zipMode === 'replace'
        ? replaceWithImportedFiles(result.files)
        : mergeImportedFiles(files, result.files)
    await onProjectChange({ ...project, files: next })
    setZipReport(result.report)
    toast(t.saved)
  }

  // Drop tabs whose files were removed
  useEffect(() => {
    const ids = new Set(files.map(f => f.id))
    setOpenTabIds(prev => prev.filter(id => ids.has(id)))
    if (selectedFileId && !ids.has(selectedFileId)) {
      setSelectedFileId(null)
      setEditorContent('')
      setEditorDirty(false)
    }
  }, [files, selectedFileId])

  const runContentSearch = () => {
    const hits = searchProjectFiles(files, contentQuery)
    setContentHits(hits)
    setShowContentSearch(true)
  }

  const openSearchHit = (hit: SearchHit) => {
    const f = files.find(x => x.id === hit.fileId)
    if (!f) return
    if (editorDirty && f.id !== selectedFileId) {
      clearAutoSaveTimer()
      void persistEditorContent()
    }
    openFileInTab(f)
  }

  const handleSaveAsUserTemplate = () => {
    const f = files.find(x => x.id === selectedFileId)
    if (!f || f.kind !== 'file') return
    const label = window.prompt(t.saveAsTemplatePrompt, f.path.split('/').pop() || 'template')
    if (!label || !label.trim()) return
    const next = addUserTemplate({
      name: label.trim(),
      defaultName: f.path.split('/').pop() || 'untitled.txt',
      content: editorDirty ? editorContent : (f.content || ''),
    })
    setUserTemplates(next)
    setSaveMessage(t.saved)
    setTimeout(() => setSaveMessage(''), 2000)
  }

  const handleDeleteUserTemplate = () => {
    if (!userTemplateId) return
    if (!window.confirm(t.confirmDeleteTemplate)) return
    const next = removeUserTemplate(userTemplateId)
    setUserTemplates(next)
    setUserTemplateId('')
  }

    const visible = files.filter(
    f => !fileSearch.trim() || f.path.toLowerCase().includes(fileSearch.trim().toLowerCase()),
  )

  return (
    <section>
      <div className="page-title-row">
        <div>
          <div className="eyebrow">{t.tabFiles}</div>
          <h1>{t.filesTitle}</h1>
          <p className="muted">{t.filesSubtitle}</p>
        </div>
        {saveMessage && <span className="save-toast">{saveMessage}</span>}
      </div>

      <div
        className={`limits-bar${usage.nearFileLimit || usage.nearSizeLimit ? ' limits-bar-warn' : ''}${usage.atFileLimit || usage.atSizeLimit ? ' limits-bar-danger' : ''}`}
        title={t.limitsHint}
      >
        <span>
          {t.limitsFiles}: <strong>{usage.fileCount}</strong> / {usage.maxFiles}
        </span>
        <span>
          {t.limitsSize}: <strong>{formatBytes(usage.totalBytes)}</strong> /{' '}
          {formatBytes(usage.maxTotalBytes)}
        </span>
        {(usage.atFileLimit || usage.atSizeLimit) && (
          <span className="limits-bar-msg">{t.limitsReached}</span>
        )}
        {!usage.atFileLimit &&
          !usage.atSizeLimit &&
          (usage.nearFileLimit || usage.nearSizeLimit) && (
            <span className="limits-bar-msg">{t.limitsNear}</span>
          )}
      </div>

      <div className="files-toolbar">
        <span className="ai-hint">
          {t.currentFolder}: <strong>{currentFolder || t.rootFolder}</strong>
        </span>
        {currentFolder && (
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setCurrentFolder('')
              setNewPath('')
            }}
          >
            {t.rootFolder}
          </button>
        )}
      </div>

      <div className="files-toolbar">
        <input
          className="files-path-input"
          value={fileSearch}
          onChange={e => setFileSearch(e.target.value)}
          placeholder={t.searchFiles}
        />
        <input
          className="files-path-input"
          value={newPath}
          onChange={e => setNewPath(e.target.value)}
          placeholder={t.fileNamePlaceholder}
        />
        <select
          className="files-path-input"
          value={userTemplateId ? `user:${userTemplateId}` : fileTemplate}
          onChange={e => {
            const v = e.target.value
            if (v.startsWith('user:')) {
              setUserTemplateId(v.slice(5))
            } else {
              setUserTemplateId('')
              setFileTemplate(v as FileTemplateId)
            }
          }}
          title={t.fileTemplate}
          style={{ maxWidth: 180 }}
        >
          {FILE_TEMPLATES.map(tpl => (
            <option key={tpl.id} value={tpl.id}>
              {t[`template_${tpl.id}` as TranslationKeys] || tpl.id}
            </option>
          ))}
          {userTemplates.length > 0 && (
            <optgroup label={t.userTemplates}>
              {userTemplates.map(ut => (
                <option key={ut.id} value={`user:${ut.id}`}>
                  {ut.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {selectedFileId && (
          <Button variant="secondary" onClick={handleSaveAsUserTemplate} title={t.saveAsTemplate}>
            {t.saveAsTemplate}
          </Button>
        )}
        {userTemplateId && (
          <Button variant="text" onClick={handleDeleteUserTemplate} title={t.deleteTemplate}>
            {t.deleteTemplate}
          </Button>
        )}
        <Button variant="secondary" onClick={() => handleCreateFile('file')}>
          <FilePlus2 size={16} />
          {t.createFile}
        </Button>
        <Button variant="secondary" onClick={() => handleCreateFile('folder')}>
          <FolderPlus size={16} />
          {t.createFolder}
        </Button>
        <select
          className="files-path-input"
          value={zipMode}
          onChange={e => setZipMode(e.target.value as 'merge' | 'replace')}
          title={t.zipImportMode}
          style={{ maxWidth: 140 }}
        >
          <option value="merge">{t.zipModeMerge}</option>
          <option value="replace">{t.zipModeReplace}</option>
        </select>
        <label className="secondary-button" style={{ cursor: 'pointer' }}>
          <Upload size={16} />
          {t.importZip}
          <input
            type="file"
            accept=".zip,application/zip"
            hidden
            onChange={e => {
              void handleImportZip(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
        <Button variant="secondary" onClick={handleSeed} title={t.seedStarterDesc}>
          {t.seedStarter}
        </Button>
        <Button variant="secondary" onClick={handleControlDocs} title={t.controlDocsDesc}>
          <FileText size={16} />
          {t.controlDocs}
        </Button>
      </div>

      <div className="files-toolbar">
        <input
          className="files-path-input"
          value={contentQuery}
          onChange={e => setContentQuery(e.target.value)}
          placeholder={t.searchInFiles}
          onKeyDown={e => {
            if (e.key === 'Enter') runContentSearch()
          }}
        />
        <Button variant="secondary" onClick={runContentSearch}>
          <Search size={16} />
          {t.searchInFilesBtn}
        </Button>
        {showContentSearch && (
          <Button
            variant="text"
            onClick={() => {
              setShowContentSearch(false)
              setContentHits([])
            }}
          >
            {t.cancel}
          </Button>
        )}
      </div>

      {showContentSearch && (
        <div className="ai-block search-results">
          <h3 className="ai-block-title">
            {t.searchResults} ({contentHits.length})
          </h3>
          {contentHits.length === 0 ? (
            <p className="muted">{t.searchNoResults}</p>
          ) : (
            <ul className="search-hit-list">
              {contentHits.map((hit, i) => (
                <li key={`${hit.fileId}-${hit.line}-${hit.column}-${i}`}>
                  <button
                    type="button"
                    className="search-hit"
                    onClick={() => openSearchHit(hit)}
                  >
                    <code>
                      {hit.path}:{hit.line}
                    </code>
                    <span>{hit.preview}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="muted" style={{ marginTop: 8, fontSize: '0.8rem' }}>
            {t.searchInFileHint}
          </p>
        </div>
      )}

      {fileError && <div className="form-error">{fileError}</div>}

      {zipReport && (
        <div className="ai-block" style={{ marginBottom: 12 }}>
          <h3 className="ai-block-title">{t.zipImportReport}</h3>
          <p>
            <strong>{t.importAccepted}:</strong> {zipReport.accepted}
            {zipReport.rejected.length > 0 && (
              <>
                {' · '}
                <strong>{t.importRejected}:</strong> {zipReport.rejected.length}
              </>
            )}
          </p>
          {zipReport.rejected.length > 0 && (
            <ul style={{ margin: '8px 0 0', paddingInlineStart: 20, fontSize: '0.9rem' }}>
              {zipReport.rejected.slice(0, 10).map((r, i) => (
                <li key={i}>
                  <code>{r.path}</code>
                  {' — '}
                  {t[zipRejectReasonKey(r.reason) as TranslationKeys] || r.reason}
                </li>
              ))}
              {zipReport.rejected.length > 10 && (
                <li>… +{zipReport.rejected.length - 10}</li>
              )}
            </ul>
          )}
          <div style={{ marginTop: 8 }}>
            <Button variant="text" onClick={() => setZipReport(null)}>
              {t.cancel}
            </Button>
          </div>
        </div>
      )}

      <div className="files-layout">
        <div className="files-tree">
          <h3>{t.fileTree}</h3>
          {files.length === 0 ? (
            <EmptyState title={t.noFiles} />
          ) : (
            <ul className="file-list">
              {visible.map(f => (
                <li key={f.id} className={`file-row ${selectedFileId === f.id ? 'active' : ''}`}>
                  <button type="button" className="file-open" onClick={() => handleSelectFile(f)}>
                    {f.kind === 'folder' ? '📁' : '📄'} {f.path}
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => handleRename(f)}
                    title={t.rename}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="delete-button"
                    onClick={() => handleDeleteFile(f.id)}
                    title={t.deleteFile}
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="files-editor">
          {openTabIds.length === 0 && !selectedFileId ? (
            <EmptyState title={t.emptyEditor} />
          ) : (
            <>
              {openTabIds.length > 0 && (
                <div className="editor-tabs" role="tablist">
                  {openTabIds.map(id => {
                    const f = files.find(x => x.id === id)
                    if (!f) return null
                    const active = id === selectedFileId
                    const dirtyMark = active && editorDirty ? ' •' : ''
                    const baseName = f.path.includes('/')
                      ? f.path.slice(f.path.lastIndexOf('/') + 1)
                      : f.path
                    return (
                      <div
                        key={id}
                        className={`editor-tab${active ? ' active' : ''}`}
                        role="tab"
                        aria-selected={active}
                      >
                        <button
                          type="button"
                          className="editor-tab-label"
                          onClick={() => handleSelectFile(f)}
                          title={f.path}
                        >
                          {baseName}
                          {dirtyMark}
                        </button>
                        <button
                          type="button"
                          className="editor-tab-close"
                          onClick={e => {
                            e.stopPropagation()
                            handleCloseTab(id)
                          }}
                          title={t.closeTab}
                          aria-label={t.closeTab}
                        >
                          ×
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
              {selectedFileId ? (
                <>
                  <div className="editor-bar">
                    <span className="editor-path">
                      {files.find(f => f.id === selectedFileId)?.path}
                      {editorDirty ? ` · ${t.unsaved}` : ''}
                    </span>
                    <Button variant="primary" onClick={handleSaveFile} disabled={!editorDirty}>
                      {t.saveFile}
                    </Button>
                  </div>
                  <CodeEditor
                    path={files.find(f => f.id === selectedFileId)?.path || ''}
                    value={editorContent}
                    theme={theme}
                    onChange={value => {
                      setEditorContent(value)
                      setEditorDirty(true)
                    }}
                    onSave={() => {
                      if (editorDirty) handleSaveFile()
                    }}
                  />
                </>
              ) : (
                <EmptyState title={t.emptyEditor} />
              )}
            </>
          )}
        </div>
      </div>
    </section>
  )
}
