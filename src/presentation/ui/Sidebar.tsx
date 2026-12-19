import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../application/gameStore'
import { guideFor, STEPS } from '../../application/guide'
import type { ViewMode } from '../scene/ClinicScene'
import { ControlsHelp } from './ControlsHelp'
import { ActionPanel } from './RoomHud'
import { usePc } from '../scene/doctorState'

export const DISCLAIMER = '学習用の簡略化で、医療行為の判断には使わないでください'

/** 右のサイドバー：進み具合・次にすること・メモ・会話・操作方法・注意書きを1か所にまとめる */
export function Sidebar({ view }: { view: ViewMode }) {
  const [open, setOpen] = useState(true)
  const phase = useGame((s) => s.phase)
  const pc = usePc((s) => s.open)
  const showBody = open && phase !== 'title'

  // パソコンを使っているあいだは、ズームした画面をふさがないよう、注意書きだけを残す
  if (pc) {
    return (
      <aside className="sidebar pc-min" aria-label="注意書き">
        <p className="disclaimer">{DISCLAIMER}</p>
      </aside>
    )
  }

  return (
    <aside className={`sidebar${open ? '' : ' collapsed'}`} aria-label="サイドバー">
      <header className="sb-head">
        <h1>脳神経内科クリニック（架空）</h1>
        <button
          type="button"
          className="sb-fold"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          title={open ? 'たたむ' : 'ひらく'}
        >
          {open ? '◂ たたむ' : '▸ ひらく'}
        </button>
      </header>
      {phase !== 'title' && <StepGuide compact={!open} />}
      {showBody && (
        <div className="sb-body">
          {phase === 'room' && !pc && <ActionPanel />}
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

/** 新しく増えたメモの id を、2秒だけ返す（最初から出ているものは含めない） */
function useFreshIds(ids: string[]) {
  const seen = useRef(new Set(ids))
  const [fresh, setFresh] = useState<string[]>([])
  const key = ids.join('|')
  useEffect(() => {
    const added = ids.filter((id) => !seen.current.has(id))
    if (added.length === 0) return
    added.forEach((id) => seen.current.add(id))
    setFresh((f) => [...f, ...added])
    const t = setTimeout(() => setFresh((f) => f.filter((id) => !added.includes(id))), 2200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return fresh
}

/** 押したボタンから、サイドバーのメモの位置まで、小さな札を 0.5 秒で飛ばす（動きを減らす設定のときは飛ばさない） */
function flyMemo(id: string, text: string) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const from = document.querySelector(`[data-item-id="${CSS.escape(id)}"]`)?.getBoundingClientRect()
  const to = document.querySelector(`[data-memo-id="${CSS.escape(id)}"]`)?.getBoundingClientRect()
  if (!from || !to) return
  const chip = document.createElement('div')
  chip.className = 'memo-chip'
  chip.textContent = text
  chip.style.left = `${from.left}px`
  chip.style.top = `${from.top}px`
  document.body.appendChild(chip)
  const anim = chip.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 0.95 },
      { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(0.85)`, opacity: 0.6 },
    ],
    { duration: 500, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'forwards' },
  )
  anim.onfinish = () => chip.remove()
  anim.oncancel = () => chip.remove()
}

/** メモ：聞いたことと見た所見が自動で溜まる（新しいものが上。増えたときは動いて知らせる） */
function Memos() {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  const done = useGame((s) => s.doneExams)
  const fresh = useFreshIds([...asked, ...done])
  const memoOf = (id: string) => c?.history.find((h) => h.id === id)?.memo ?? c?.exams.find((e) => e.id === id)?.finding ?? ''
  useEffect(() => {
    // 描画のあと（飛び先の位置が決まってから）に飛ばす
    const ids = fresh
    if (ids.length === 0) return
    const raf = requestAnimationFrame(() => ids.forEach((id) => flyMemo(id, memoOf(id))))
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh.join('|')])
  if (!c) return null
  const item = (id: string, text: string | undefined) => (
    <li key={id} data-memo-id={id} className={fresh.includes(id) ? 'fresh' : undefined}>
      {fresh.includes(id) && <span className="new-tag">NEW</span>}
      {text}
    </li>
  )
  const total = asked.length + done.length
  return (
    <section className="sb-section" aria-label="メモ">
      <h3>
        メモ{' '}
        <span key={total} className="count">
          {total}
        </span>
      </h3>
      <h4>聞いたこと</h4>
      {asked.length === 0 ? (
        <p className="muted">まだありません</p>
      ) : (
        <ul>{[...asked].reverse().map((id) => item(id, c.history.find((h) => h.id === id)?.memo))}</ul>
      )}
      <h4>診察で見たこと</h4>
      {done.length === 0 ? (
        <p className="muted">まだありません</p>
      ) : (
        <ul>{[...done].reverse().map((id) => item(id, c.exams.find((e) => e.id === id)?.finding))}</ul>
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
