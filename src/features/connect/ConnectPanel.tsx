import { Loader2, ScanQrCode } from 'lucide-react'
import { useState } from 'react'
import { connection } from '@/connection/manager'
import { normalizeCode } from '@/connection/protocol'
import { useConnection } from '@/connection/store'
import { useWallNews } from '@/connection/wall'
import { Button } from '@/ui/Button'
import { QrScanner } from './QrScanner'

const TV_PAGE = `${window.location.host}${import.meta.env.BASE_URL}tv`

/** Pairs with the projector: scan its QR or type its code. */
export function ConnectPanel() {
  const conn = useConnection()
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const target = normalizeCode(code)
  const mine = conn.role === 'controller'
  const connected = mine && conn.status === 'connected'
  if (connected && scanning) setScanning(false)
  const busy = mine && !connected && target === conn.code

  return (
    <div className="space-y-4">
      <ConnStatus />
      {!connected && scanning && (
        <QrScanner onCode={(found) => { setScanning(false); connection.connectController(found) }} onClose={() => setScanning(false)} />
      )}
      {!connected && !scanning && (
        <>
          <p className="text-[15px] text-text-1">Abre AMBIENT en el proyector. La pared mostrará un QR y un código.</p>
          <Button variant={target ? 'ghost' : 'primary'} block className="min-h-15 text-lg" onClick={() => setScanning(true)} icon={<ScanQrCode size={22} />}>Escanear el QR</Button>
          <form
            className="space-y-2"
            onSubmit={(e) => { e.preventDefault(); if (target) connection.connectController(target) }}
          >
            <label htmlFor="pair-code" className="text-sm text-text-2">O escribe el código</label>
            <div className="flex gap-2">
              <input
                id="pair-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={7}
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                data-testid="pair-code"
                className="min-h-13 min-w-0 flex-1 rounded-control border border-line bg-surface-2 px-3 text-center font-mono text-xl tracking-[0.25em] uppercase"
                placeholder="ABC234"
              />
              <Button type="submit" variant={target ? 'primary' : 'ghost'} className="min-h-13" disabled={!target || busy} icon={busy && <Loader2 size={18} className="animate-spin motion-reduce:animate-none" />}>
                {busy ? 'Conectando…' : 'Conectar'}
              </Button>
            </div>
          </form>
          <details className="rounded-control bg-surface-2 p-3 text-sm">
            <summary className="min-h-11 cursor-pointer py-2 text-text-1">¿Aún no tienes AMBIENT en el proyector?</summary>
            <p className="pb-2 text-text-2">
              En el navegador del proyector abre <code className="font-mono text-accent-soft [overflow-wrap:anywhere]">{TV_PAGE}</code>. Ahí instalas la app, o la usas sin instalar.
            </p>
          </details>
        </>
      )}
      {mine && !scanning && <Button block onClick={() => connection.disconnect()}>{conn.paired ? 'Olvidar proyector' : 'Cancelar'}</Button>}
    </div>
  )
}

function ConnStatus() {
  const c = useConnection()
  const ready = useWallNews()?.ready
  if (c.status === 'idle' || c.role === 'receiver') return null
  const away = c.paired && c.status !== 'connected'
  const label = c.status === 'connected' ? 'Conectado' : c.status === 'failed' ? 'Falló la conexión' : away ? `Buscando el proyector ${c.code}` : c.status === 'connecting' ? 'Conectando…' : 'Reintentando…'
  const tone = c.status === 'connected' ? 'text-cyan' : c.status === 'failed' ? 'text-danger' : 'text-warn'
  return (
    <div role="status" className="rounded-control bg-surface-2 p-3 text-sm" data-testid="conn-status">
      <div className={`font-semibold ${tone}`}>{label}</div>
      {ready && <div className="mt-1 text-text-1">El proyector dibuja por su cuenta. Puedes bloquear el iPhone o usar otras apps.</div>}
      {c.latencyMs != null && c.status === 'connected' && <div className="mt-1 text-text-2 tabular">Responde en {c.latencyMs} ms{c.wallFps ? ` · ${c.wallFps} imágenes por segundo en la pared` : ''}</div>}
      {c.error && <div className="mt-1 text-text-2">{c.error}</div>}
      {away && !c.error && <div className="mt-1 text-text-2">Puede estar apagado o dormido. Se conectará solo cuando responda y recibirá los cambios que hagas aquí.</div>}
      {c.transfer && <div className="mt-1 text-text-2 tabular">Enviando “{c.transfer.name}” {Math.round(c.transfer.progress * 100)} %</div>}
    </div>
  )
}
