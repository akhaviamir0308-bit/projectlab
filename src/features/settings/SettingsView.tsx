import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import type { Project, ProjectKind, ProjectStage, ProjectStatus } from '../../core/types'
import type { TranslationKeys } from '../../i18n'
import { downloadFullProjectExport } from '../../core/exportService'
import { Button } from '../../ui/Button'

interface Props {
  project: Project
  onProjectChange: (p: Project) => Promise<Project | null>
  t: Record<TranslationKeys, string>
  isFa: boolean
}

export function SettingsView({ project, onProjectChange, t }: Props) {
  const [name, setName] = useState(project.name)
  const [description, setDescription] = useState(project.description)
  const [kind, setKind] = useState<ProjectKind>(project.kind)
  const [stage, setStage] = useState<ProjectStage>(project.stage)
  const [status, setStatus] = useState<ProjectStatus>(project.status)
  const [saveMessage, setSaveMessage] = useState('')

  useEffect(() => {
    setName(project.name)
    setDescription(project.description)
    setKind(project.kind)
    setStage(project.stage)
    setStatus(project.status)
  }, [project.id, project.updatedAt]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = () => {
    void onProjectChange({
      ...project,
      name: name.trim() || project.name,
      description: description.trim(),
      kind,
      stage,
      status,
    }).then(() => {
      setSaveMessage(t.saved)
      setTimeout(() => setSaveMessage(''), 2000)
    })
  }

  const handleExportFull = () => {
    downloadFullProjectExport(project)
    setSaveMessage(t.exportDone)
    setTimeout(() => setSaveMessage(''), 2000)
  }

  return (
    <section>
      <div className="page-title-row">
        <div>
          <div className="eyebrow">{t.tabSettings}</div>
          <h1>{t.editProject}</h1>
        </div>
        {saveMessage && <span className="save-toast">{saveMessage}</span>}
      </div>

      <div className="settings-form" style={{ maxWidth: 480 }}>
        <label>
          <span>{t.projectName}</span>
          <input value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label>
          <span>{t.description}</span>
          <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} />
        </label>
        <label>
          <span>{t.projectKind}</span>
          <select value={kind} onChange={e => setKind(e.target.value as ProjectKind)}>
            <option value="static">{t.kindStatic}</option>
            <option value="react-vite">{t.kindReact}</option>
            <option value="needs-backend">{t.kindBackend}</option>
          </select>
        </label>
        <label>
          <span>{t.stage}</span>
          <select value={stage} onChange={e => setStage(e.target.value as ProjectStage)}>
            {(
              [
                'discovery',
                'planning',
                'design',
                'development',
                'testing',
                'published',
              ] as ProjectStage[]
            ).map(s => (
              <option key={s} value={s}>
                {t[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{t.status}</span>
          <select value={status} onChange={e => setStatus(e.target.value as ProjectStatus)}>
            <option value="active">{t.statusActive}</option>
            <option value="archived">{t.statusArchived}</option>
            <option value="completed">{t.statusCompleted}</option>
          </select>
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Button variant="primary" onClick={handleSave}>
            {t.saveChanges}
          </Button>
          <Button variant="secondary" onClick={handleExportFull} title={t.exportFullProjectDesc}>
            <Download size={16} />
            {t.exportFullProject}
          </Button>
        </div>
      </div>
    </section>
  )
}
