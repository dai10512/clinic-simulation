import { useEffect, useState } from 'react'
import { useGame, type RoomMode } from '../../application/gameStore'
import { usePc } from '../scene/doctorState'
import { ChartPanel } from './ChartPanel'

// MonitorSpot が旧パスから読んでいるあいだの互換。読み先が ChartPanel.tsx に変わったら消してよい
export { ChartPanel }

const MODES: { value: RoomMode; label: string }[] = [
  { value: 'interview', label: '問診' },
  { value: 'exam', label: '診察' },
  { value: 'chart', label: 'カルテ' },
]

/** 3. 診察室の画面：3D の下端に患者の字幕と、パソコンの閉じるボタン。操作パネル・メモは左のサイドバー */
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

/** 操作パネル（問診・診察・カルテの切り替えと、その中身）。左のサイドバーに置く */
export function ActionPanel() {
  const mode = useGame((s) => s.mode)
  const setMode = useGame((s) => s.setMode)
  return (
    <section className={`panel${mode === 'chart' ? ' tall' : ''}`} aria-label="診察室の操作">
      <nav className="mode-tabs">
        {MODES.map((m) => (
          <button key={m.value} type="button" aria-pressed={mode === m.value} onClick={() => setMode(m.value)}>
            {m.label}
          </button>
        ))}
      </nav>
      {mode === 'interview' && <InterviewPanel />}
      {mode === 'exam' && <ExamPanel />}
      {mode === 'chart' && <ChartPanel />}
    </section>
  )
}

/** 4. 問診パネル */
function InterviewPanel() {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  const ask = useGame((s) => s.ask)
  if (!c) return null
  return (
    <>
      <h3>質問する</h3>
      <div className="button-list">
        {c.history.map((h) => (
          <button
            key={h.id}
            type="button"
            data-item-id={h.id}
            className={asked.includes(h.id) ? 'done' : ''}
            onClick={() => ask(h.id)}
          >
            {h.label}
            {asked.includes(h.id) && <span className="preview">聞いた：{h.memo}</span>}
          </button>
        ))}
      </div>
    </>
  )
}

/** 5. 診察モード */
function ExamPanel() {
  const c = useGame((s) => s.caseData)
  const done = useGame((s) => s.doneExams)
  const examine = useGame((s) => s.examine)
  if (!c) return null
  return (
    <>
      <h3>診察する</h3>
      <div className="button-list">
        {c.exams.map((e) => (
          <button
            key={e.id}
            type="button"
            data-item-id={e.id}
            className={done.includes(e.id) ? 'done' : ''}
            onClick={() => examine(e.id)}
          >
            {e.label}
            {done.includes(e.id) && <span className="preview">見た：{e.finding}</span>}
          </button>
        ))}
      </div>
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
