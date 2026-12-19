import { useEffect, useState } from 'react'
import { useGame } from '../../application/gameStore'
import { usePc } from '../scene/doctorState'
import { DISCLAIMER } from './Sidebar'

/** 3. 診察室の画面：3D の下端に患者の字幕と、パソコンの閉じるボタン。操作・メモは左のサイドバー（Sidebar） */
export function RoomHud() {
  const bubble = useGame((s) => s.bubble)
  const pc = usePc((s) => s.open)
  // 診察室の画面を出るとき（判断へ進むなど）は、パソコンを閉じておく
  useEffect(() => () => usePc.getState().setOpen(false), [])

  return (
    <>
      {bubble && !pc && <Subtitle key={bubble} text={bubble} />}
      {pc && <ChartTutorial />}
      {pc && (
        // パソコンを使っているあいだ：カルテは3Dのモニターの画面に出る（MonitorSpot）。ここには閉じるボタンだけ
        <button type="button" className="pc-close" onClick={() => usePc.getState().setOpen(false)}>
          パソコンを閉じる（Esc）
        </button>
      )}
    </>
  )
}

/** カルテを初めて開いたときだけ出す、3つの手順の案内。閉じたら、二度と出さない（画面は操作をふさがない） */
function ChartTutorial() {
  const seen = useGame((s) => s.tutorialSeen)
  const dismiss = useGame((s) => s.dismissTutorial)
  if (seen) return null
  return (
    <div className="tutorial" role="dialog" aria-label="カルテの書き方">
      <h2>カルテの書き方（2ステップ）</h2>
      <ol>
        <li>
          <b>①</b> 左のカードごとに、<b>S に入れる</b>（患者さんが話したこと）か <b>O に入れる</b>（診察で分かったこと）を押す
        </li>
        <li>
          <b>②</b> 全部入れたら「判断へ進む」を押す
        </li>
      </ol>
      <p className="tutorial-sub">間違えたら、もう一度押すか、カルテの欄の ✕ で外せます。ドラッグでも入れられます。</p>
      {/* 狭い画面では、この案内がサイドバーの注意書きに重なるので、ここにも出す */}
      <p className="tutorial-note">{DISCLAIMER}</p>
      <button type="button" className="primary" onClick={dismiss}>
        わかった（もう表示しない）
      </button>
    </div>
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
