import { useEffect } from 'react'
import { useGame } from '../../application/gameStore'
import { useDoctor, usePc } from './doctorState'
import { MONITORS_BOX } from './pcLayout'
import { Hotspot } from './parts/Hotspot'

/**
 * 机の電子カルテ（モニター）の「使える場所」。クリックすると、座って画面にズームし、カルテを書ける。
 * 診察室の画面（phase が room）のときだけ使える。ほかの画面では閉じる場所がないので、反応させない。
 *  */
export function MonitorSpot() {
  const open = usePc((s) => s.open)
  const inRoom = useGame((s) => s.phase) === 'room'

  // 診察室の画面を出たら、パソコンは必ず閉じる（閉じるボタンの出ない画面に取り残さない）
  useEffect(() => {
    if (!inRoom) usePc.getState().setOpen(false)
  }, [inRoom])

  const activate = () => {
    if (!inRoom) return
    // 立っていたら、まず椅子に座る
    if (!useDoctor.getState().seated) useDoctor.getState().sit()
    usePc.getState().setOpen(true)
  }
  const box = MONITORS_BOX
  return (
    <>
      {!open && inRoom && (
        <Hotspot
          position={[box.x, box.y - box.h / 2 - 0.02, box.z + 0.01]}
          size={[box.w + 0.04, box.h + 0.04, 0.08]}
          onActivate={activate}
        />
      )}
    </>
  )
}
