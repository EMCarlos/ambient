import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import { connection } from '@/connection/manager'
import { useStore } from '@/store'
import { useHashRouter } from '@/lib/hashRouter'
import { startPlaybackController } from '@/lib/playback'
import { useShownScreen, type Loaders } from '@/lib/shownScreen'
import { HomeScreen } from '@/features/home/HomeScreen'
import { LibraryScreen } from '@/features/library/LibraryScreen'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { ProjectionScreen } from '@/features/projection/ProjectionScreen'
import { TabBar } from '@/ui/TabBar'
import { Toast } from '@/ui/Toast'
import { useAccent } from '@/ui/useAccent'

const SCREENS: Loaders = {
  home: () => HomeScreen,
  library: () => LibraryScreen,
  settings: () => SettingsScreen,
  projection: () => ProjectionScreen,
  studio: () => import('@/features/studio/StudioScreen').then((m) => m.StudioScreen),
  onboarding: () => import('@/features/onboarding/Onboarding').then((m) => m.Onboarding),
  receiver: () => import('@/features/receiver/ReceiverScreen').then((m) => m.ReceiverScreen),
}

export function App() {
  const ready = useStore((s) => s.ready)
  const onboardingDone = useStore((s) => s.settings.onboardingDone)
  useHashRouter()
  useAccent()

  useEffect(() => {
    void useStore.getState().hydrate()
    return startPlaybackController()
  }, [])

  useEffect(() => {
    if (ready && !onboardingDone && window.location.hash === '' ) useStore.getState().go('onboarding')
  }, [ready, onboardingDone])

  const shown = useShownScreen(SCREENS, ready)

  // The projector's screen lets go of the connection when it leaves, not when another one is asked for.
  const isController = !!shown && shown.screen !== 'receiver'
  useEffect(() => {
    if (isController) connection.resume()
  }, [isController])

  if (!shown) return <div className="grid h-full place-items-center font-display text-2xl text-text-2">AMBIENT</div>

  const { screen, View, from } = shown
  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex h-full max-w-3xl flex-col" data-testid="app-root">
        <div key={screen} data-from={from} className={`flex min-h-0 flex-1 flex-col ${from ? 'enter' : ''}`}>
          <View />
        </div>
        {(screen === 'home' || screen === 'library' || screen === 'settings') && <TabBar />}
        {screen !== 'receiver' && screen !== 'projection' && <Toast />}
      </div>
    </MotionConfig>
  )
}
