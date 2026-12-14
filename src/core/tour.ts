/**
 * Product tour steps — pure content keys (i18n resolves labels).
 */
export const TOUR_STORAGE_KEY = 'projectlab.tour.done.v1'

export type TourStepId =
  | 'welcome'
  | 'create'
  | 'files'
  | 'preview'
  | 'versions'
  | 'publish'
  | 'done'

export interface TourStep {
  id: TourStepId
  titleKey: string
  bodyKey: string
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    titleKey: 'tour_welcome_title',
    bodyKey: 'tour_welcome_body',
  },
  {
    id: 'create',
    titleKey: 'tour_create_title',
    bodyKey: 'tour_create_body',
  },
  {
    id: 'files',
    titleKey: 'tour_files_title',
    bodyKey: 'tour_files_body',
  },
  {
    id: 'preview',
    titleKey: 'tour_preview_title',
    bodyKey: 'tour_preview_body',
  },
  {
    id: 'versions',
    titleKey: 'tour_versions_title',
    bodyKey: 'tour_versions_body',
  },
  {
    id: 'publish',
    titleKey: 'tour_publish_title',
    bodyKey: 'tour_publish_body',
  },
  {
    id: 'done',
    titleKey: 'tour_done_title',
    bodyKey: 'tour_done_body',
  },
]

export function isTourDone(): boolean {
  try {
    return localStorage.getItem(TOUR_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function markTourDone(): void {
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function resetTourDone(): void {
  try {
    localStorage.removeItem(TOUR_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
