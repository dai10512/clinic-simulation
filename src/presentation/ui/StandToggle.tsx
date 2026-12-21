import { useEffect, useState } from 'react'
import { useGame } from '../../application/gameStore'
import { useDoctor, usePc } from '../scene/doctorState'
import type { ViewMode } from '../scene/ClinicScene'

/** 右下の「立ち上がる／座る」ボタン。診察室にいるあいだ、いつでも立ち歩ける。初めだけ短い案内を出す */
export function StandToggle({ view }: { view: ViewMode }) {
  const phase = useGame((s) => s.phase)
  const seated = useDoctor((s) => s.seated)
  const pc = usePc((s) => s.open)
  const [hint, setHint] = useState(true)
  const active = phase === 'room' && view === 'doctor' && !pc

  useEffect(() => {
    if (!active) return
    const t = window.setTimeout(() => setHint(false), 9000)
    return () => window.clearTimeout(t)
  }, [active])
  useEffect(() => {
    if (!seated) setHint(false)
  }, [seated])

  if (!active) return null
  return (
    <div className="stand-toggle">
      {hint && seated && <p className="stand-hint">E で立ち上がる・WASD で歩く</p>}
      <button
        type="button"
        onClick={() => {
          const d = useDoctor.getState()
          if (d.seated) d.stand()
          else d.sit()
        }}
      >
        <span className="tool-label-wide">{seated ? '立ち上がる（E）' : '席に座る'}</span>
        <span className="tool-label-short">{seated ? '立つ（E）' : '座る'}</span>
      </button>
    </div>
  )
}
