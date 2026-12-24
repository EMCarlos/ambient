import { useConnection } from '@/connection/store'
import { useStore } from '@/store'

/**
 * Non-React controller for autoplay, sleep timer and screen wake lock.
 * Runs on a 1 s tick so it stays cheap and never touches the render loop.
 */
let lastSwitch = Date.now()
let wake: WakeLockSentinel | null = null
let unattendedDepth = 0

/** Epoch ms of the last visual change, for the rotation countdown. */
export const lastSwitchAt = () => lastSwitch
export const setLastSwitchAt = (at: number) => { lastSwitch = at }

/** Wraps store changes nobody asked for (rotation, sleep timer, the projector's show) so they are not sent as taps. */
export function unattended(change: () => void) {
  unattendedDepth++
  try { change() } finally { unattendedDepth-- }
}
export const isUnattended = () => unattendedDepth > 0

/** The projector runs the show for its iPhone, except when the iPhone itself is mirrored to the wall without it. */
function runsShow() {
  const { role, status } = useConnection.getState()
  return role !== 'controller' || (useStore.getState().screen === 'projection' && status !== 'connected')
}

async function updateWakeLock() {
  const { screen } = useStore.getState()
  const want = screen === 'projection' || screen === 'receiver'
  try {
    if (want && (!wake || wake.released) && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wake = await navigator.wakeLock.request('screen')
    } else if (!want && wake) {
      await wake.release()
      wake = null
    }
  } catch { /* wake lock denied (low power mode) */ }
}

export function startPlaybackController(): () => void {
  const unsub = useStore.subscribe((s, prev) => {
    if (s.profile.visualId !== prev.profile.visualId) lastSwitch = Date.now()
  })
  const timer = setInterval(() => {
    const s = useStore.getState()
    const { playback } = s.profile
    const now = Date.now()
    if (runsShow()) {
      if (playback.autoplay && s.playing && !s.blackout && now - lastSwitch >= playback.intervalSec * 1000) {
        lastSwitch = now
        unattended(() => s.nextVisual())
      }
      if (s.sleepAt && now >= s.sleepAt) unattended(() => s.applyShow({ sleepAt: null, blackout: true }))
    }
    void updateWakeLock()
  }, 1000)
  const onVis = () => void updateWakeLock()
  document.addEventListener('visibilitychange', onVis)
  return () => { unsub(); clearInterval(timer); document.removeEventListener('visibilitychange', onVis) }
}
