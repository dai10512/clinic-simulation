import { useState } from 'react'
import { useGame } from '../../application/gameStore'
import { guideFor, STEPS } from '../../application/guide'
import { usePc } from '../scene/doctorState'
import type { ViewMode } from '../scene/ClinicScene'
import { ControlsHelp } from './ControlsHelp'

export const DISCLAIMER = '学習用の簡略化で、医療行為の判断には使わないでください'

/** 右のサイドバー：進み具合・次にすること・メモ・会話・操作方法・注意書きを1か所にまとめる */
export function Sidebar({ view, onToggleView }: { view: ViewMode; onToggleView: () => void }) {
  const [open, setOpen] = useState(true)
  const phase = useGame((s) => s.phase)
  const pc = usePc((s) => s.open)
  const showBody = open && phase !== 'title'

  return (
    <aside className={`sidebar${open ? '' : ' collapsed'}${pc ? ' with-pc-close' : ''}`} aria-label="サイドバー">
      <header className="sb-head">
        <h1>脳神経内科クリニック（架空）</h1>
        <button
          type="button"
          className="sb-fold"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          title={open ? 'たたむ' : 'ひらく'}
        >
          {open ? '▸ たたむ' : '◂ ひらく'}
        </button>
      </header>
      {phase !== 'title' && <StepGuide compact={!open} />}
      {showBody && (
        <div className="sb-body">
          <button type="button" className="view-toggle" onClick={onToggleView}>
            {view === 'doctor' ? '部屋の全体を見る' : '医師の目線に戻る'}
          </button>
          {(phase === 'room' || phase === 'decision') && <Memos />}
          {phase === 'room' && <Talk />}
        </div>
      )}
      {open && (
        <details className="sb-help">
          <summary>操作方法</summary>
          <ControlsHelp view={view} />
        </details>
      )}
      <p className="disclaimer">{DISCLAIMER}</p>
    </aside>
  )
}

/** 進み具合の一覧と、次にすること */
function StepGuide({ compact }: { compact: boolean }) {
  const phase = useGame((s) => s.phase)
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  const done = useGame((s) => s.doneExams)
  const soapS = useGame((s) => s.soapS)
  const soapO = useGame((s) => s.soapO)
  const assessmentId = useGame((s) => s.assessmentId)
  const decisionId = useGame((s) => s.decisionId)
  const { current, next } = guideFor({
    phase,
    askedCount: asked.length,
    askedTotal: c?.history.length ?? 0,
    examCount: done.length,
    examTotal: c?.exams.length ?? 0,
    memoCount: asked.length + done.length,
    sortedCount: new Set([...soapS, ...soapO]).size,
    assessmentChosen: assessmentId !== null,
    decisionChosen: decisionId !== null,
  })

  if (compact) {
    return (
      <section className="step-guide" aria-label="進み具合">
        <p className="next-action">
          <span>いま：{STEPS[current]}</span>
          {next}
        </p>
      </section>
    )
  }
  return (
    <section className="step-guide" aria-label="進み具合">
      <ol>
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={i < current ? 'done' : i === current ? 'now' : ''}
            aria-current={i === current ? 'step' : undefined}
          >
            <span className="dot">{i < current ? '✓' : i + 1}</span>
            <span className="step-name">{label}</span>
            {i === current && <span className="next-action">{next}</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}

/** メモ：聞いたことと見た所見が自動で溜まる */
function Memos() {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  const done = useGame((s) => s.doneExams)
  if (!c) return null
  return (
    <section className="sb-section" aria-label="メモ">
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
    </section>
  )
}

/** 会話の記録：質問と答えを、聞いた順に出す（あとから読み返せる） */
function Talk() {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  if (!c || asked.length === 0) return null
  return (
    <section className="sb-section" aria-label="会話の記録">
      <h3>会話の記録</h3>
      <ul className="talk">
        {asked.map((id) => {
          const h = c.history.find((x) => x.id === id)
          if (!h) return null
          return (
            <li key={id}>
              <span className="q">医師「{h.label}」</span>
              <span className="a">患者「{h.answer}」</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
