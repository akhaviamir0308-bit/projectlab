import { useState } from 'react'
import { FilePlus2, FolderPlus, Upload, Trash2, FileText } from 'lucide-react'
import type { Project, ProjectFile } from '../../core/types'
import type { TranslationKeys } from '../../i18n'
import { normalizePath, canCreatePath, resolveUnderFolder } from '../../core/pathValidation'
import { uid } from '../../core/uid'
import { buildStarterFiles } from '../../core/seedStarter'
import { importZipFiles, mergeImportedFiles } from '../../core/zipImport'
import { buildControlDocs, mergeControlDocs } from '../../core/controlDocs'
import { EmptyState } from '../../ui/EmptyState'
import { Button } from '../../ui/Button'

interface Props {
  project: Project
  onProjectChange: (p: Project) => Promise<Project | null>
  t: Record<TranslationKeys, string>
  isFa: boolean
}

export function FilesView({ project, onProjectChange, t, isFa }: Props) {
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null)
  const [editorContent, setEditorContent] = useState('')
  const [editorDirty, setEditorDirty] = useState(false)
  const [newPath, setNewPath] = useState('')
  const [currentFolder, setCurrentFolder] = useState('')
  const [fileSearch, setFileSearch] = useState('')
  const [fileError, setFileError] = useState('')
  const [saveMessage, setSaveMessage] = useState('')

  const files = project.files || []

  const toast = (msg: string) => {
    setSaveMessage(msg)
    setTimeout(() => setSaveMessage(''), 2000)
  }

  const handleCreateFile = (kind: 'file' | 'folder') => {
    setFileError('')
    const resolved = resolveUnderFolder(newPath, currentFolder)
    const check = canCreatePath(resolved, kind, files)
    if (check.ok === false) {
      setFileError(t[check.errorKey])
      return
    }
    const path = normalizePath(resolved)
    const now = new Date().toISOString()
    const entry: ProjectFile = {
      id: uid('file'),
      path,
      kind,
      content: kind === 'file' ? '' : undefined,
      updatedAt: now,
    }
    const next = [...files, entry].sort((a, b) => a.path.localeCompare(b.path))
    void onProjectChange({ ...project, files: next }).then(() => {
      setNewPath('')
      if (kind === 'file') {
        setSelectedFileId(entry.id)
        setEditorContent('')
        setEditorDirty(false)
      }
    })
  }

  const handleSelectFile = (f: ProjectFile) => {
    if (f.kind === 'folder') {
      setCurrentFolder(f.path)
      setNewPath(f.path + '/')
      setSelectedFileId(null)
      return
    }
    if (editorDirty && f.id !== selectedFileId && !window.confirm(t.confirmDiscardEdits)) return
    setSelectedFileId(f.id)
    setEditorContent(f.content || '')
    setEditorDirty(false)
    const parent = f.path.includes('/') ? f.path.split('/').slice(0, -1).join('/') : ''
    setCurrentFolder(parent)
  }

  const handleSaveFile = () => {
    if (!selectedFileId) return
    const next = files.map(f =>
      f.id === selectedFileId
        ? { ...f, content: editorContent, updatedAt: new Date().toISOString() }
        : f,
    )
    void onProjectChange({ ...project, files: next }).then(() => {
      setEditorDirty(false)
      toast(t.saved)
    })
  }

  const handleDeleteFile = (id: string) => {
    if (!window.confirm(t.confirmDeleteFile)) return
    const next = files.filter(f => f.id !== id)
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
    const result = await importZipFiles(list[0])
    if (result.ok === false) {
      const key = result.errorKey as TranslationKeys
      setFileError(t[key] || result.errorKey)
      return
    }
    const next = mergeImportedFiles(files, result.files)
    await onProjectChange({ ...project, files: next })
    toast(t.saved)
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
        <Button variant="secondary" onClick={() => handleCreateFile('file')}>
          <FilePlus2 size={16} />
          {t.createFile}
        </Button>
        <Button variant="secondary" onClick={() => handleCreateFile('folder')}>
          <FolderPlus size={16} />
          {t.createFolder}
        </Button>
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

      {fileError && <div className="form-error">{fileError}</div>}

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
          {!selectedFileId ? (
            <EmptyState title={t.emptyEditor} />
          ) : (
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
              <textarea
                className="code-editor"
                value={editorContent}
                onChange={e => {
                  setEditorContent(e.target.value)
                  setEditorDirty(true)
                }}
                onKeyDown={e => {
                  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                    e.preventDefault()
                    if (editorDirty) handleSaveFile()
                  }
                }}
                spellCheck={false}
              />
            </>
          )}
        </div>
      </div>
    </section>
  )
}
