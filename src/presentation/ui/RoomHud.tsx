import { useEffect, useState } from 'react'
import { useGame } from '../../application/gameStore'
import { usePc } from '../scene/doctorState'

/** 3. 診察室の画面：3D の下端に患者の字幕と、パソコンの閉じるボタン。操作・メモは左のサイドバー（Sidebar） */
export function RoomHud() {
  const bubble = useGame((s) => s.bubble)
  const pc = usePc((s) => s.open)
  // 診察室の画面を出るとき（判断へ進むなど）は、パソコンを閉じておく
  useEffect(() => () => usePc.getState().setOpen(false), [])

  return (
    <>
      {bubble && !pc && <Subtitle key={bubble} text={bubble} />}
      {pc && (
        // パソコンを使っているあいだ：カルテは3Dのモニターの画面に出る（MonitorSpot）。ここには閉じるボタンだけ
        <button type="button" className="pc-close" onClick={() => usePc.getState().setOpen(false)}>
          パソコンを閉じる（Esc）
        </button>
      )}
    </>
  )
}

/** 患者の返事を、3D の下端に字幕として出す（中央をふさがない）。しばらくすると消える */
function Subtitle({ text }: { text: string }) {
  const [shown, setShown] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setShown(false), 9000)
    return () => clearTimeout(t)
  }, [])
  if (!shown) return null
  return (
    <div className="subtitle" role="status">
      <span className="bubble-who">患者</span>「{text}」
    </div>
  )
}
