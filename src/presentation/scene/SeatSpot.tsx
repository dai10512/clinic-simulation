import { useEffect } from 'react'
import { useGame } from '../../application/gameStore'
import { DOCTOR_SEAT, useDoctor, usePc } from './doctorState'
import { MonitorSpot } from './MonitorSpot'
import { Hotspot } from './parts/Hotspot'

/**
 * 医師の椅子の「座れる場所」。立っているときだけ出る。
 * 床に緑の輪をうっすら出し、カーソルを当てると明るくして「クリックで座る」の札を出す。
 */
export function SeatSpot() {
  const seated = useDoctor((s) => s.seated)
  const sit = useDoctor((s) => s.sit)

  // タイトルに戻ったら、また椅子に座った状態から始める
  const phase = useGame((s) => s.phase)
  useEffect(() => {
    if (phase === 'title') useDoctor.getState().sit()
  }, [phase])

  // E（またはスペース）で立ち上がる。一人称でも全体を見ているときでも、常に効くようここで受ける。
  // 日本語入力がオンでも効くよう、文字ではなくキーの位置（code）で見る
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return
      // Esc でパソコンを閉じる（入力欄にいても閉じてよい）
      if (ev.code === 'Escape' && usePc.getState().open) {
        usePc.getState().setOpen(false)
        return
      }
      // パソコンを見ているあいだは、先に Esc で閉じてもらう（スペースが見落としで椅子を立たせないように）
      if (usePc.getState().open) return
      if (ev.code !== 'KeyE' && ev.code !== 'Space') return
      if (!useDoctor.getState().seated) return
      // 文字を打っている最中（入力欄）は奪わない
      const t = ev.target as HTMLElement | null
      if (t && (t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'))
        return
      ev.preventDefault()
      // ボタンにフォーカスが残っていると、スペースを離したときにそのボタンが押されてしまう
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      useDoctor.getState().stand()
    }
    // 右クリックでもパソコンを閉じる
    const onContext = (ev: MouseEvent) => {
      if (!usePc.getState().open) return
      ev.preventDefault()
      usePc.getState().setOpen(false)
    }
    // ボタンを押したあとにフォーカスが残ると、E・スペース・WASD がボタンに取られるので、押したら外す
    const onClick = () => {
      const a = document.activeElement
      if (a instanceof HTMLButtonElement) a.blur()
    }
    window.addEventListener('click', onClick)
    window.addEventListener('keydown', onKey)
    window.addEventListener('contextmenu', onContext)
    return () => {
      window.removeEventListener('click', onClick)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('contextmenu', onContext)
    }
  }, [])
  return (
    <>
      {/* 机のパソコン（ClinicScene に足さなくてよいよう、ここから出す） */}
      <MonitorSpot />
      {!seated && (
        <Hotspot position={[DOCTOR_SEAT.x, 0, DOCTOR_SEAT.z]} size={[0.7, 1, 0.7]} onActivate={sit}>
          {(hover) => (
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.38, 0.45, 40]} />
              <meshBasicMaterial color={hover ? '#4fd1a0' : '#6fc3a0'} transparent opacity={hover ? 0.95 : 0.35} />
            </mesh>
          )}
        </Hotspot>
      )}
    </>
  )
}
