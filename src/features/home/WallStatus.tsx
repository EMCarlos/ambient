import { Cast, ChevronRight, Loader2, LockKeyhole } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useConnection } from '@/connection/store'
import { useWallNews, type WallNews } from '@/connection/wall'
import { useStore } from '@/store'

/** Until then an unconfirmed tap keeps the last confirmed title, so it does not blink. */
const PATIENCE_MS = 900

/** What the projector is doing, confirmed by the projector itself. Opens the connection details. */
export function WallStatus({ onOpen }: { onOpen: () => void }) {
  const connected = useConnection((c) => c.status === 'connected')
  const playing = useStore((s) => s.playing)
  const blackout = useStore((s) => s.blackout)
  const news = useWallNews()
  const slow = useSlow(!!news?.brief)
  const [confirmed, setConfirmed] = useState<WallNews | null>(null)
  if (news && !news.brief && news.title !== confirmed?.title) setConfirmed(news)
  if (!news) return null
  const held = news.brief && !slow && confirmed?.ready
  const Icon = news.ready ? LockKeyhole : connected && !held ? Loader2 : Cast
  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="connect-open"
      data-ready={news.ready}
      className={`press flex min-h-15 w-full items-center gap-3 rounded-control border px-3 py-2 text-left ${news.ready ? 'border-cyan/45 bg-cyan-tint' : 'border-line bg-surface-1'}`}
    >
      <Icon size={20} aria-hidden className={news.ready ? 'shrink-0 text-cyan' : `shrink-0 text-text-2 ${Icon === Loader2 ? 'animate-spin motion-reduce:animate-none' : ''}`} />
      <span role="status" className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[15px] leading-snug font-semibold text-text-1">
          {news.ready && playing && !blackout && <span aria-hidden className="size-2 shrink-0 rounded-full bg-magenta" />}
          <span className="truncate">{held ? confirmed.title : news.title}</span>
        </span>
        <span className="block text-sm leading-snug text-text-2">{news.detail}</span>
      </span>
      <ChevronRight size={18} aria-hidden className="shrink-0 text-text-2" />
    </button>
  )
}

function useSlow(waiting: boolean) {
  const [slow, setSlow] = useState(waiting)
  useEffect(() => {
    if (!waiting) return
    const t = setTimeout(() => setSlow(true), PATIENCE_MS)
    return () => { clearTimeout(t); setSlow(false) }
  }, [waiting])
  return waiting && slow
}
