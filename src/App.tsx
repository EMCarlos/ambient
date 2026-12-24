import { lazy, Suspense, useEffect } from 'react'
import { connection } from '@/connection/manager'
import { useStore } from '@/store'
import { useHashRouter } from '@/lib/hashRouter'
import { startPlaybackController } from '@/lib/playback'
import { HomeScreen } from '@/features/home/HomeScreen'
import { LibraryScreen } from '@/features/library/LibraryScreen'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { ProjectionScreen } from '@/features/projection/ProjectionScreen'
import { TabBar } from '@/ui/TabBar'
import { Toast } from '@/ui/Toast'

const StudioScreen = lazy(() => import('@/features/studio/StudioScreen').then((m) => ({ default: m.StudioScreen })))
const Onboarding = lazy(() => import('@/features/onboarding/Onboarding').then((m) => ({ default: m.Onboarding })))
const ReceiverScreen = lazy(() => import('@/features/receiver/ReceiverScreen').then((m) => ({ default: m.ReceiverScreen })))

export function App() {
  const screen = useStore((s) => s.screen)
  const ready = useStore((s) => s.ready)
  const onboardingDone = useStore((s) => s.settings.onboardingDone)
  useHashRouter()

  useEffect(() => {
    void useStore.getState().hydrate()
    return startPlaybackController()
  }, [])

  useEffect(() => {
    if (ready && !onboardingDone && window.location.hash === '' ) useStore.getState().go('onboarding')
  }, [ready, onboardingDone])

  const isReceiver = screen === 'receiver'
  useEffect(() => {
    if (ready && !isReceiver) connection.resume()
  }, [ready, isReceiver])

  if (!ready) return <div className="grid h-full place-items-center font-display text-2xl text-text-2">AMBIENT</div>

  const chrome = screen === 'home' || screen === 'library' || screen === 'settings'
  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col" data-testid="app-root">
      <Suspense fallback={<div className="grid flex-1 place-items-center text-text-2">Cargando…</div>}>
        {screen === 'home' && <HomeScreen />}
        {screen === 'library' && <LibraryScreen />}
        {screen === 'settings' && <SettingsScreen />}
        {screen === 'studio' && <StudioScreen />}
        {screen === 'onboarding' && <Onboarding />}
        {screen === 'receiver' && <ReceiverScreen />}
        {screen === 'projection' && <ProjectionScreen />}
      </Suspense>
      {chrome && <TabBar />}
      {!isReceiver && screen !== 'projection' && <Toast />}
    </div>
  )
}
