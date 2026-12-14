import { useState } from 'react'
import { X, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import type { TranslationKeys } from '../i18n'
import { TOUR_STEPS, markTourDone } from '../core/tour'
import { Button } from './Button'

interface Props {
  open: boolean
  onClose: () => void
  t: Record<TranslationKeys, string>
  isFa: boolean
}

export function ProductTour({ open, onClose, t, isFa }: Props) {
  const [index, setIndex] = useState(0)
  if (!open) return null

  const step = TOUR_STEPS[index]
  const isFirst = index === 0
  const isLast = index === TOUR_STEPS.length - 1
  const title = t[step.titleKey as TranslationKeys] || step.titleKey
  const body = t[step.bodyKey as TranslationKeys] || step.bodyKey

  const finish = () => {
    markTourDone()
    onClose()
    setIndex(0)
  }

  const next = () => {
    if (isLast) finish()
    else setIndex(i => i + 1)
  }

  const prev = () => {
    if (!isFirst) setIndex(i => i - 1)
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="modal-card tour-card">
        <div className="page-title-row" style={{ marginBottom: 8 }}>
          <h2 id="tour-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} />
            {t.tourTitle}
          </h2>
          <Button variant="text" onClick={finish} title={t.tourSkip}>
            <X size={18} />
          </Button>
        </div>

        <div className="tour-progress" aria-hidden>
          {TOUR_STEPS.map((s, i) => (
            <span key={s.id} className={`tour-dot ${i === index ? 'active' : i < index ? 'done' : ''}`} />
          ))}
        </div>

        <p className="tour-step-label">
          {index + 1} / {TOUR_STEPS.length}
        </p>
        <h3 className="tour-step-title">{title}</h3>
        <p className="tour-step-body">{body}</p>

        <div className="tour-actions">
          <Button variant="secondary" onClick={finish}>
            {t.tourSkip}
          </Button>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="secondary" onClick={prev} disabled={isFirst}>
              {isFa ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
              {t.tourBack}
            </Button>
            <Button variant="primary" onClick={next}>
              {isLast ? t.tourFinish : t.tourNext}
              {!isLast && (isFa ? <ChevronLeft size={16} /> : <ChevronRight size={16} />)}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
