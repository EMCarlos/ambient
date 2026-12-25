import { Presentation } from 'lucide-react'
import type { ReactNode } from 'react'
import { useStore } from '@/store'
import { Button } from '@/ui/Button'
import { Sheet } from '@/ui/Sheet'
import { ConnectPanel } from './ConnectPanel'

const Step = ({ n, children }: { n: number; children: ReactNode }) => (
  <li className="flex gap-3">
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-3 font-mono text-sm">{n}</span>
    <span className="pt-0.5 text-text-1">{children}</span>
  </li>
)

export function ConnectSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const go = useStore((s) => s.go)
  return (
    <Sheet open={open} title="Conectar proyector" onClose={onClose} tall>
      <ConnectPanel />

      <details className="rounded-control bg-surface-2 p-3 text-sm" data-testid="other-ways">
        <summary className="min-h-11 cursor-pointer py-2 text-text-1">Otras formas: duplicar pantalla o cable HDMI</summary>
        <div className="space-y-4 pb-2">
          <p className="text-text-1">Aquí la pared copia lo que ves en el iPhone. <strong>Si lo bloqueas o cambias de app, la proyección se corta.</strong></p>
          <h3 className="text-[15px] font-semibold">Duplicar pantalla</h3>
          <ol className="space-y-3">
            <Step n={1}>Conecta el proyector y el iPhone a la misma red Wi-Fi.</Step>
            <Step n={2}>En el proyector abre su app de AirPlay, por ejemplo AirPin.</Step>
            <Step n={3}>En el iPhone abre el Centro de control, toca <b>Duplicar pantalla</b> y elige el proyector. Una web no puede iniciar ni detectar esta conexión.</Step>
          </ol>
          <h3 className="text-[15px] font-semibold">Cable HDMI</h3>
          <ol className="space-y-3">
            <Step n={1}>Conecta un adaptador USB-C a HDMI con un cable HDMI.</Step>
            <Step n={2}>En el proyector cambia la fuente a HDMI. AMBIENT no puede detectar el cable: verás la imagen en la pared.</Step>
          </ol>
          <Button block onClick={() => { onClose(); go('projection') }} icon={<Presentation size={20} />} data-testid="start-projection">Proyectar desde este iPhone</Button>
          <p className="text-text-2">Gira el iPhone en horizontal. Mantén pulsado para ver los controles y activa un Foco para que no salgan notificaciones en la pared.</p>
        </div>
      </details>

      <details className="rounded-control bg-surface-2 p-3 text-sm">
        <summary className="min-h-11 cursor-pointer py-2 text-text-1">Solución de problemas</summary>
        <ul className="list-disc space-y-2 pb-2 pl-5 text-text-2">
          <li>No conecta: revisa el código, que los dos tengan Internet y que AMBIENT siga abierto en el proyector. Una red de invitados o muy restringida puede bloquear la conexión.</li>
          <li>El proyector no aparece en “Duplicar pantalla”: deben estar en la misma red y el router no debe aislar los dispositivos.</li>
          <li>Franjas negras: usa el iPhone en horizontal o cambia el formato en Ajustes.</li>
          <li>Imagen deformada: apaga el <b>keystone automático</b> del proyector.</li>
          <li>Imagen tenue sobre madera oscura: usa el preset <b>Dark Wood</b> o <b>Black Surface</b> y baja la luz del lugar.</li>
        </ul>
      </details>
    </Sheet>
  )
}
