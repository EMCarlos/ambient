import { Cable, Cast, Loader2, QrCode, Tv } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { connection } from '@/connection/manager'
import { normalizeCode } from '@/connection/protocol'
import { useConnection } from '@/connection/store'
import { useStore } from '@/store'
import { Button } from '@/ui/Button'
import { Segmented } from '@/ui/Controls'
import { Sheet } from '@/ui/Sheet'

type Mode = 'airplay' | 'receiver' | 'hdmi'

const Step = ({ n, children }: { n: number; children: ReactNode }) => (
  <li className="flex gap-3">
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink-700 font-mono text-sm">{n}</span>
    <span className="pt-0.5 text-[15px] text-ink-100">{children}</span>
  </li>
)

export function readConnectParam(): string | null {
  const m = window.location.hash.match(/[?&]connect=([A-Za-z0-9]+)/)
  return m ? m[1]! : null
}

export function ConnectSheet({ open, onClose, onDisconnect }: { open: boolean; onClose: () => void; onDisconnect: () => void }) {
  const [initialCode] = useState(() => readConnectParam())
  const [mode, setMode] = useState<Mode>(initialCode ? 'receiver' : 'airplay')
  const [code, setCode] = useState(initialCode?.toUpperCase() ?? '')
  const conn = useConnection()
  const go = useStore((s) => s.go)

  const busy = conn.status === 'connecting' || conn.status === 'reconnecting'
  const valid = normalizeCode(code) !== null

  return (
    <Sheet open={open} title="Conectar proyector" onClose={onClose} tall>
      <Segmented<Mode>
        label="Método de conexión"
        value={mode}
        onChange={setMode}
        options={[{ value: 'airplay', label: 'AirPlay' }, { value: 'receiver', label: 'Receptor' }, { value: 'hdmi', label: 'HDMI' }]}
      />

      {mode === 'airplay' && (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-ink-300"><Cast size={18} /> Duplicar pantalla de iOS. La web no puede iniciar ni detectar esta conexión: tú la haces desde el iPhone.</p>
          <ol className="space-y-3">
            <Step n={1}>Conecta el proyector y el iPhone a la <b>misma red Wi-Fi</b>.</Step>
            <Step n={2}>En el proyector abre la app <b>AirPlay</b> o <b>AirPin</b> (o pulsa el botón AirPlay del control remoto).</Step>
            <Step n={3}>En el iPhone abre el <b>Centro de control</b> (desliza desde la esquina superior derecha).</Step>
            <Step n={4}>Toca <b>Duplicar pantalla</b> y elige el nombre de tu proyector.</Step>
            <Step n={5}>Vuelve a AMBIENT, toca <b>Proyectar</b> y gira el iPhone en horizontal.</Step>
          </ol>
          <p className="rounded-control bg-ink-800 p-3 text-sm text-ink-300">Mientras dura el espejo, lo que ves en el iPhone es lo que se proyecta. Activa un Foco (No molestar) para que no aparezcan notificaciones en la pared.</p>
          <Button variant="primary" block onClick={() => { onClose(); go('projection') }}>Ir al modo proyección</Button>
        </div>
      )}

      {mode === 'receiver' && (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-ink-300"><Tv size={18} /> El proyector dibuja los visuales por su cuenta; el iPhone solo envía ajustes. Necesita un navegador en el proyector.</p>
          <ol className="space-y-3">
            <Step n={1}>En el navegador del proyector abre esta misma web y entra en <b>Ajustes → Abrir receptor</b> (o añade <code className="font-mono text-ember-300">#/receiver</code> a la dirección).</Step>
            <Step n={2}>Verás un <b>código de 6 caracteres</b> y un QR.</Step>
            <Step n={3}>Escríbelo aquí o escanea el QR con la cámara del iPhone.</Step>
          </ol>
          <label className="block">
            <span className="text-sm text-ink-300">Código del proyector</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={7}
              inputMode="text"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              data-testid="pair-code"
              className="mt-1 min-h-14 w-full rounded-control border border-ink-700 bg-ink-800 px-4 text-center font-mono text-2xl tracking-[0.3em] uppercase"
              placeholder="ABC234"
            />
          </label>
          <div className="flex gap-2">
            <Button variant="primary" className="flex-1" disabled={!valid || busy} onClick={() => void connection.connectController(code)} icon={busy ? <Loader2 size={18} className="animate-spin" /> : <QrCode size={18} />}>
              {busy ? 'Conectando…' : 'Conectar'}
            </Button>
            {conn.role === 'controller' && <Button onClick={onDisconnect}>Desconectar</Button>}
          </div>
          <ConnStatus />
        </div>
      )}

      {mode === 'hdmi' && (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-ink-300"><Cable size={18} /> La opción más estable y sin latencia. AMBIENT no puede detectar el cable desde la web: lo sabrás porque la imagen aparece en la pared.</p>
          <ol className="space-y-3">
            <Step n={1}>Usa un adaptador <b>USB-C a HDMI</b> (iPhone 15 o posterior) con un cable HDMI.</Step>
            <Step n={2}>En el proyector cambia la fuente a <b>HDMI</b>.</Step>
            <Step n={3}>El iPhone se duplicará solo. Abre AMBIENT y toca <b>Proyectar</b>.</Step>
          </ol>
        </div>
      )}

      <details className="rounded-control bg-ink-800 p-3 text-sm">
        <summary className="min-h-11 cursor-pointer py-2 text-ink-100">Solución de problemas</summary>
        <ul className="list-disc space-y-2 pl-5 pb-2 text-ink-300">
          <li>El proyector no aparece en “Duplicar pantalla”: ambos deben estar en la misma red y sin “aislamiento de clientes” en el router.</li>
          <li>Imagen con franjas negras: el mapping se calibra sobre una salida 16:9; usa el iPhone en horizontal o cambia el formato en Ajustes.</li>
          <li>Imagen deformada: desactiva el <b>keystone automático</b> del proyector, que distorsiona el mapping.</li>
          <li>Receptor no conecta: revisa el código, que ambas pantallas tengan Internet y que la página Receptor siga abierta. Redes distintas o muy restringidas pueden bloquear WebRTC.</li>
          <li>Imagen muy tenue sobre madera oscura: usa el preset <b>Dark Wood</b> o <b>Black Surface</b> y baja la luz ambiente.</li>
        </ul>
      </details>
    </Sheet>
  )
}

function ConnStatus() {
  const c = useConnection()
  if (c.role !== 'controller' && c.status === 'idle') return null
  const label = { idle: 'Sin conexión', connecting: 'Conectando…', connected: 'Conectado', reconnecting: 'Reconectando…', disconnected: 'Desconectado', failed: 'Falló la conexión' }[c.status]
  const tone = c.status === 'connected' ? 'text-ok' : c.status === 'failed' || c.status === 'disconnected' ? 'text-danger' : 'text-warn'
  return (
    <div role="status" className="rounded-control bg-ink-800 p-3 text-sm" data-testid="conn-status">
      <div className={tone}>{label}{c.latencyMs != null && c.status === 'connected' ? ` · ${c.latencyMs} ms` : ''}</div>
      {c.error && <div className="mt-1 text-ink-300">{c.error}</div>}
      {c.transfer && <div className="mt-1 text-ink-300">Enviando “{c.transfer.name}” {Math.round(c.transfer.progress * 100)}%</div>}
    </div>
  )
}
