import type { AppStore } from '@/store'
import type { Guide } from '@/store/types'

export const NO_GUIDE: Guide = { pattern: 'none', borders: false, marks: false, surfaceId: null, corner: null, points: [] }

type State = Pick<AppStore, 'screen' | 'studioMode' | 'calibration' | 'receivedGuide' | 'selectedSurfaceId' | 'selectedVertex' | 'draft'>

/** The guide this device draws. The iPhone also forwards it to the projector. */
export function activeGuide({ screen, studioMode, calibration, receivedGuide, selectedSurfaceId, selectedVertex, draft }: State): Guide {
  const { pattern, borders, marks } = calibration
  const adjusting = { ...NO_GUIDE, pattern, borders, ...(draft ? { points: draft.points } : { surfaceId: selectedSurfaceId, corner: selectedVertex }) }
  switch (screen) {
    case 'receiver': return receivedGuide
    case 'projection': return { ...NO_GUIDE, pattern }
    case 'onboarding': return studioMode === 'edit' ? adjusting : { ...NO_GUIDE, pattern }
    case 'studio':
      if (marks) return { ...NO_GUIDE, marks }
      return studioMode === 'edit' ? adjusting : NO_GUIDE
    default: return NO_GUIDE
  }
}
