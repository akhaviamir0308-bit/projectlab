import { Button } from './Button'
import type { TranslationKeys } from '../i18n'

interface Props {
  message: string
  detail?: string | null
  t: Record<TranslationKeys, string>
  onRetry: () => void
  onExportBackup: () => void
  retrying?: boolean
}

export function StorageBanner({
  message,
  detail,
  t,
  onRetry,
  onExportBackup,
  retrying = false,
}: Props) {
  return (
    <div className="storage-banner" role="alert">
      <div className="storage-banner-text">
        <strong>{message}</strong>
        {detail && <span className="storage-banner-detail">{detail}</span>}
        <p className="storage-banner-hint">{t.storageMemoryHint}</p>
      </div>
      <div className="storage-banner-actions">
        <Button variant="secondary" onClick={onExportBackup}>
          {t.exportBackupNow}
        </Button>
        <Button variant="primary" onClick={onRetry} disabled={retrying}>
          {retrying ? t.storageRetrying : t.storageRetry}
        </Button>
      </div>
    </div>
  )
}
