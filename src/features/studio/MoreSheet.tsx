import { useState } from 'react'
import { Segmented } from '@/ui/Controls'
import { Sheet } from '@/ui/Sheet'
import { CalibrationPanel } from './CalibrationPanel'
import { SurfacesPanel } from './SurfacesPanel'

/** Everything that is not needed to place surfaces and choose what they show. */
export function MoreSheet({ open, onClose, onForgetPhoto }: { open: boolean; onClose: () => void; onForgetPhoto: (() => void) | null }) {
  const [tab, setTab] = useState<'surfaces' | 'calibration'>('surfaces')
  return (
    <Sheet open={open} title="Más" onClose={onClose} tall>
      <Segmented label="Sección" value={tab} onChange={setTab} options={[{ value: 'surfaces', label: 'Superficies' }, { value: 'calibration', label: 'Calibración' }]} />
      {tab === 'surfaces' ? <SurfacesPanel onForgetPhoto={onForgetPhoto} /> : <CalibrationPanel />}
    </Sheet>
  )
}
