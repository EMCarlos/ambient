import { useStore } from '@/store'

/**
 * Non-React controller for autoplay, sleep timer and screen wake lock.
 * Runs on a 1 s tick so it stays cheap and never touches the render loop.
 */
let lastSwitch = Date.now()
let wake: WakeLockSentinel | null = null

/** Epoch ms of the last visual change, for the rotation countdown. */
export const lastSwitchAt = () => lastSwitch

async function updateWakeLock(want: boolean) {
  try {
    if (want && !wake && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wake = await navigator.wakeLock.request('screen')
      wake.addEventListener('release', () => { wake = null })
    } else if (!want && wake) {
      await wake.release()
      wake = null
    }
  } catch { /* wake lock denied (low power mode) */ }
}

export function startPlaybackController(): () => void {
  let prevVisual = useStore.getState().profile.visualId
  const unsub = useStore.subscribe((s) => {
    if (s.profile.visualId !== prevVisual) { prevVisual = s.profile.visualId; lastSwitch = Date.now() }
  })
  const timer = setInterval(() => {
    const s = useStore.getState()
    const { playback } = s.profile
    const now = Date.now()
    if (playback.autoplay && s.playing && !s.blackout && now - lastSwitch >= playback.intervalSec * 1000) {
      lastSwitch = now
      s.nextVisual()
    }
    if (s.sleepAt && now >= s.sleepAt) {
      useStore.setState({ sleepAt: null, sleepMinutes: 0, blackout: true })
    }
    void updateWakeLock(s.screen === 'projection' || (s.playing && !s.blackout && s.screen === 'receiver'))
  }, 1000)
  const onVis = () => { if (document.visibilityState === 'visible') void updateWakeLock(useStore.getState().screen === 'projection') }
  document.addEventListener('visibilitychange', onVis)
  return () => { unsub(); clearInterval(timer); document.removeEventListener('visibilitychange', onVis) }
}
