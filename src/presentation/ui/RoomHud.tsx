import { useEffect } from 'react'
import { useGame, type RoomMode } from '../../application/gameStore'
import { usePc } from '../scene/doctorState'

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

/** 6. カルテ（S・O をメモから選ぶ。A・P は次の「判断」で選ぶ） */
export function ChartPanel() {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  const done = useGame((s) => s.doneExams)
  const soapS = useGame((s) => s.soapS)
  const soapO = useGame((s) => s.soapO)
  const toggleSoap = useGame((s) => s.toggleSoap)
  const goDecision = useGame((s) => s.goDecision)
  if (!c) return null

  const memos = [
    ...asked.map((id) => ({
      id,
      text: c.history.find((h) => h.id === id)?.memo ?? id,
    })),
    ...done.map((id) => ({
      id,
      text: c.exams.find((e) => e.id === id)?.finding ?? id,
    })),
  ]

  return (
    <>
      <h3>カルテ（SOAP）</h3>
      {memos.length === 0 ? (
        <p className="muted">まだメモがありません。問診と診察をしてください。</p>
      ) : (
        <table className="soap-table">
          <thead>
            <tr>
              <th>メモ</th>
              <th title="S：患者の訴え">S</th>
              <th title="O：診察で見たこと">O</th>
            </tr>
          </thead>
          <tbody>
            {memos.map((m) => (
              <tr key={m.id}>
                <td>{m.text}</td>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`${m.text} を S に入れる`}
                    checked={soapS.includes(m.id)}
                    onChange={() => toggleSoap('S', m.id)}
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`${m.text} を O に入れる`}
                    checked={soapO.includes(m.id)}
                    onChange={() => toggleSoap('O', m.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="muted">S＝患者の訴え、O＝診察で見たこと。A（考えられること）と P（今後の方針）は次で選びます。</p>
      <button type="button" className="primary" onClick={goDecision}>
        判断へ進む
      </button>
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
