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
            <MainScreen />
          </ScreenHtml>
          <ScreenHtml monitor={EMR_MONITORS.sub} className="pc-sub">
            <SubScreen />
          </ScreenHtml>
        </>
      )}
      {!open && inRoom && (
        <Hotspot
          // Hotspot の position は枠の底。MONITORS_BOX.y は中心なので、枠の高さの半分だけ下げて、モニターにぴったり重ねる
          position={[box.x, box.y - (box.h + 0.04) / 2, box.z]}
          size={[box.dx + 0.04, box.h + 0.04, box.dz + 0.04]}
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
  const scale = ((m.w - 0.02) * 40) / SCREEN_PX.w
  return (
    <Html
      transform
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

/** メインのモニター：カルテ（左）と、処方・検査・処置の欄（右）。内容は症例のデータにあるものだけ */
function MainScreen() {
  const c = useGame((s) => s.caseData)
  if (!c) return null
  return (
    <>
      <div className="pc-tabs">
        <span className="pc-tab pc-tab-on">カルテ</span>
      </div>
      <div className="pc-patient">
        患者：{c.patient.name}（{c.patient.age}歳 {c.patient.sex}）　主訴：「{c.patient.chiefComplaint}」
      </div>
      <div className="pc-cols">
        <div className="pc-col-main">
          <ChartPanel />
        </div>
        <div className="pc-col-side">
          <h3>処方・検査・処置</h3>
          <p className="muted">この学習では扱いません</p>
        </div>
      </div>
      <div className="pc-foot">過去の受診：初診のためなし</div>
    </>
  )
}

/** サブのモニター：問診票と、聞いたこと。タブは見せかけ */
function SubScreen() {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  if (!c) return null
  return (
    <>
      <div className="pc-tabs">
        <span className="pc-tab pc-tab-on">問診票</span>
        <span className="pc-tab">画像</span>
        <span className="pc-tab">過去記録</span>
      </div>
      <div>
        年齢・性別：{c.patient.age}歳 {c.patient.sex}
      </div>
      <div>主訴：「{c.patient.chiefComplaint}」</div>
      <h3>聞いたこと</h3>
      {asked.length === 0 ? (
        <p className="muted">まだありません</p>
      ) : (
        <ul>
          {asked.map((id) => (
            <li key={id}>{c.history.find((h) => h.id === id)?.memo ?? id}</li>
          ))}
        </ul>
      )}
      <div className="muted">画像・過去記録：なし</div>
    </>
  )
}
