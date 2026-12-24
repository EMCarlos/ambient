import type { AppStore } from '@/store'
import type { Guide } from '@/store/types'

export const NO_GUIDE: Guide = { pattern: 'none', borders: false }

/** The guide this device draws. The iPhone also forwards it to the projector. */
export function activeGuide({ screen, studioMode, calibration, receivedGuide }: Pick<AppStore, 'screen' | 'studioMode' | 'calibration' | 'receivedGuide'>): Guide {
  const { pattern, borders } = calibration
  switch (screen) {
    case 'receiver': return receivedGuide
    case 'projection': return { pattern, borders: false }
    case 'onboarding': return { pattern, borders: borders && studioMode === 'edit' }
    case 'studio': return studioMode === 'edit' ? { pattern, borders } : NO_GUIDE
    default: return NO_GUIDE
  }
}
