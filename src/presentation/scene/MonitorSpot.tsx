import { useEffect, type ReactNode } from 'react'
import { Html } from '@react-three/drei'
import { useGame } from '../../application/gameStore'
import { useDoctor, usePc } from './doctorState'
import { ChartPanel } from '../ui/ChartPanel'
import { EMR_MONITORS, MONITORS_BOX, SCREEN_PX } from './pcLayout'
import { Hotspot } from './parts/Hotspot'

/**
 * 机の電子カルテ（モニター）の「使える場所」。クリックすると、座って画面にズームし、カルテを書ける。
 * 診察室の画面（phase が room）のときだけ使える。ほかの画面では閉じる場所がないので、反応させない。
 *  */
export function MonitorSpot() {
  const open = usePc((s) => s.open)
  const inRoom = useGame((s) => s.phase) === 'room'
  const patient = useGame((s) => s.caseData?.patient)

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
      {open && inRoom && (
        <>
          <ScreenHtml monitor={EMR_MONITORS.main} className="pc-onscreen">
            <ChartPanel />
          </ScreenHtml>
          {patient && (
            <ScreenHtml monitor={EMR_MONITORS.sub} className="pc-sub">
              <h3>患者情報</h3>
              <div>年齢：{patient.age}歳</div>
              <div>性別：{patient.sex}</div>
              <div>主訴：「{patient.chiefComplaint}」</div>
            </ScreenHtml>
          )}
        </>
      )}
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

type Monitor = (typeof EMR_MONITORS)['main']

/**
 * モニターの画面に HTML を貼る。画面の大きさ（px）を SCREEN_PX に決め、モニターの幅に合わせて縮める。
 * drei の Html（transform）は 1px が世界の 1/40 の大きさになる（scale = 1 のとき）。
 */
function ScreenHtml({ monitor: m, className, children }: { monitor: Monitor; className: string; children: ReactNode }) {
  const scale = ((m.w - 0.03) * 40) / SCREEN_PX.w
  return (
    <Html
      transform
      occlude="blending"
      zIndexRange={[10, 0]}
      scale={scale}
      position={[m.x + Math.sin(m.yaw) * 0.02, m.y, m.z + Math.cos(m.yaw) * 0.02]}
      rotation={[0, m.yaw, 0]}
    >
      <div className={className} style={{ width: SCREEN_PX.w, height: SCREEN_PX.h }}>
        {children}
      </div>
    </Html>
  )
}
