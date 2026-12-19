import { useEffect } from 'react'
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

/** 3. 診察室の画面：下に切り替え、右にメモ、左下に操作パネル */
export function RoomHud() {
  const mode = useGame((s) => s.mode)
  const setMode = useGame((s) => s.setMode)
  const bubble = useGame((s) => s.bubble)
  const pc = usePc((s) => s.open)
  // 診察室の画面を出るとき（判断へ進むなど）は、パソコンを閉じておく
  useEffect(() => () => usePc.getState().setOpen(false), [])

  return (
    <>
      {bubble && (
        <div className="bubble" role="status">
          <span className="bubble-who">患者</span>「{bubble}」
        </div>
      )}
      {pc ? (
        // パソコンを使っているあいだ：カルテは3Dのモニターの画面に出る（MonitorSpot）。ここには閉じるボタンだけ
        <button type="button" className="pc-close" onClick={() => usePc.getState().setOpen(false)}>
          パソコンを閉じる（Esc）
        </button>
      ) : (
        <>
          <MemoPanel />
          <div className="panel">
            {mode === 'interview' && <InterviewPanel />}
            {mode === 'exam' && <ExamPanel />}
            {mode === 'chart' && <ChartPanel />}
          </div>
          <nav className="mode-tabs" aria-label="診察室の操作">
            {MODES.map((m) => (
              <button key={m.value} type="button" aria-pressed={mode === m.value} onClick={() => setMode(m.value)}>
                {m.label}
              </button>
            ))}
          </nav>
        </>
      )}
    </>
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
          <button key={h.id} type="button" className={asked.includes(h.id) ? 'done' : ''} onClick={() => ask(h.id)}>
            {h.label}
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
          <button key={e.id} type="button" className={done.includes(e.id) ? 'done' : ''} onClick={() => examine(e.id)}>
            {e.label}
          </button>
        ))}
      </div>
    </>
  )
}

/** 右のメモ：聞いたことと見た所見が自動で溜まる */
function MemoPanel() {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  const done = useGame((s) => s.doneExams)
  if (!c) return null
  return (
    <aside className="memo" aria-label="メモ">
      <h3>メモ</h3>
      <h4>聞いたこと</h4>
      {asked.length === 0 ? (
        <p className="muted">まだありません</p>
      ) : (
        <ul>
          {asked.map((id) => (
            <li key={id}>{c.history.find((h) => h.id === id)?.memo}</li>
          ))}
        </ul>
      )}
      <h4>診察で見たこと</h4>
      {done.length === 0 ? (
        <p className="muted">まだありません</p>
      ) : (
        <ul>
          {done.map((id) => (
            <li key={id}>{c.exams.find((e) => e.id === id)?.finding}</li>
          ))}
        </ul>
      )}
    </aside>
  )
}
