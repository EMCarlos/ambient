import { renderSVG } from 'uqr'
import { useEffect, useMemo } from 'react'
import { connection } from '@/connection/manager'
import { useConnection } from '@/connection/store'
import { useStore } from '@/store'
import { EngineView } from '@/ui/EngineView'

const KEY = 'ambient:receiver-code'

/** Runs on the projector's browser: renders locally and obeys the paired controller. */
export function ReceiverScreen() {
  const c = useConnection()
  const profileName = useStore((s) => s.profile.name)

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY) ?? undefined
    void connection.startReceiver(saved).then((code) => sessionStorage.setItem(KEY, code))
    return () => connection.disconnect()
  }, [])

  const pairUrl = useMemo(() => (c.code ? `${window.location.origin}${window.location.pathname}#/home?connect=${c.code}` : ''), [c.code])
  const qr = useMemo(() => (pairUrl ? renderSVG(pairUrl, { ecc: 'M', border: 1, whiteColor: '#f4ede4', blackColor: '#120d0a' }) : ''), [pairUrl])
  const showCode = !c.paired

  return (
    <div className="fixed inset-0 bg-black" data-testid="receiver-root" style={{ cursor: 'none' }}>
      <EngineView fit="fill" className="size-full" />
      {showCode && (
        <div className="absolute inset-0 grid place-items-center bg-bg/90 p-6">
          <div className="flex max-w-3xl flex-wrap items-center justify-center gap-10">
            <div className="text-center">
              <div className="font-display text-4xl">AMBIENT</div>
              <div className="text-xl text-text-2">Receptor</div>
              <p className="mt-2 text-text-2">Abre AMBIENT en tu iPhone, toca Conectar, elige Receptor e ingresa:</p>
              <div className="mt-4 font-mono text-7xl tracking-[0.25em] text-amber" data-testid="receiver-code">{c.code ?? '------'}</div>
              <p className="mt-4 text-sm text-text-2" role="status" data-testid="receiver-status">
                {c.status === 'failed' ? c.error : c.status === 'connecting' ? 'Registrando el receptor…' : c.status === 'reconnecting' ? 'Reconectando con el servidor…' : c.error ?? `Esperando al iPhone · perfil actual: ${profileName}`}
              </p>
            </div>
            {qr && <div className="size-48 rounded-card bg-text-1 p-2" role="img" aria-label="Código QR de emparejamiento" dangerouslySetInnerHTML={{ __html: qr }} />}
          </div>
        </div>
      )}
    </div>
  )
}
