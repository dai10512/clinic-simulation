import { useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useGame, type RoomMode } from '../../application/gameStore'
import { guideFor, STEPS, waitingForPatient } from '../../application/guide'
import { numberedOptionIndex } from '../../application/shortcuts'
import { isEditingTarget } from './shortcutTargets'
import { CHART_CARD_TYPE } from './chartDrag'
import { useDoctor, usePc } from '../scene/doctorState'
import type { ViewMode } from '../scene/ClinicScene'
import { usePatientPresence } from '../scene/patientPresence'
import { useRoof } from '../scene/roofState'
import { ControlsHelp } from './ControlsHelp'
import { ProceedButton, useJustPlaced } from './ProceedButton'
import { StandToggle } from './StandToggle'
import { VisualStyleToggle } from './VisualStyleToggle'
import { useSidebarCollapsed, useSidebarPreferences } from './sidebarState'

export const DISCLAIMER = '学習用の簡略化で、医療行為の判断には使わないでください'

/** サイドバーをたたんでいるか（3D の画面を広く見たいとき用） */
/** 段階 → 診察室の mode（問診・診察・カルテの3つだけ対応） */
const STEP_MODE: Record<number, RoomMode> = {
  1: 'interview',
  2: 'exam',
  3: 'chart',
}

/** 左のサイドバー：進み方の一覧（アコーディオン）。操作・結果・メモは、各段階の中に出す */
export function Sidebar({ view, onToggleView, sceneUnavailable }: { view: ViewMode; onToggleView: () => void; sceneUnavailable: boolean }) {
  const [help, setHelp] = useState(false)
  const helpToggle = useRef<HTMLButtonElement>(null)
  const phase = useGame((s) => s.phase)
  const pc = usePc((s) => s.open)
  const roofOpen = useRoof((s) => s.open)
  const toggleRoof = useRoof((s) => s.toggle)
  const collapsed = useSidebarCollapsed(phase)
  const setCollapsed = useSidebarPreferences((state) => state.setCollapsed)
  const toggleCollapsed = () => setCollapsed(phase, !collapsed)

  // タイトル画面では、中身が空なので出さない（注意書きはタイトルのカードにある）
  if (phase === 'title') return null

  if (collapsed) {
    return (
      <>
        <aside key="collapsed" className="sidebar collapsed" aria-label="サイドバー（たたんでいます）">
          <button type="button" className="sb-collapse" aria-expanded={false} onClick={toggleCollapsed}>
            ☰ メニューを開く
          </button>
          {phase === 'room' && !pc && <PanelFeedback />}
          {!sceneUnavailable && <StandToggle view={view} />}
          <p className="disclaimer">
            <span className="dev-badge">開発版（サンプル）</span>
            {DISCLAIMER}
          </p>
        </aside>
      </>
    )
  }

  // パソコンを使っているあいだは、サイドバーを「カルテを書くときの見返し」にする
  if (pc) {
    return (
      <aside key="pc" className="sidebar pc-ref" aria-label="見返し">
        <header className="sb-head">
          <h1>診察メモ</h1>
          <button type="button" className="sb-collapse" title="カルテの書き方をもう一度見る" onClick={() => {
            useGame.setState({ tutorialSeen: false })
            requestAnimationFrame(() => document.getElementById('chart-guide-heading')?.focus())
          }}>
            ？ 書き方
          </button>
          <button type="button" className="sb-collapse" aria-label="サイドバーをたたむ" aria-expanded onClick={toggleCollapsed} title="サイドバーをたたむ">
            ◀
          </button>
        </header>
        <div className="sidebar-scroll">
          <Reference />
        </div>
        <p className="disclaimer">
          <span className="dev-badge">開発版（サンプル）</span>
          {DISCLAIMER}
        </p>
      </aside>
    )
  }

  return (
    <>
      <aside key="main" className="sidebar" aria-label="サイドバー">
        <header className="sb-head">
          <h1>脳神経内科（架空）</h1>
          <button type="button" className="sb-collapse" aria-label="サイドバーをたたむ" aria-expanded onClick={toggleCollapsed} title="サイドバーをたたむ">
            ◀
          </button>
        </header>
        {phase === 'room' && !help && <PanelFeedback />}
        <div className="sidebar-scroll">
          {phase === 'room' && !help && <RoomGuide sceneUnavailable={sceneUnavailable} />}
          {phase === 'room' && (
            <div className="sb-head sb-tools-row">
              <div className="sb-tools">
                <button ref={helpToggle} type="button" aria-controls={help ? 'controls-guide' : undefined} aria-expanded={help} aria-label="操作方法" title="操作方法" onClick={() => setHelp(!help)}>
                  ？
                </button>
                {phase === 'room' && (
                  <button
                    type="button"
                    data-open-chart
                    aria-label="パソコンでカルテを書く"
                    title="問診・診察の途中でも、パソコンでカルテを書けます"
                    onClick={() => {
                      if (!useDoctor.getState().seated) useDoctor.getState().sit()
                      usePc.getState().setOpen(true)
                    }}
                  >
                    <span className="tool-label-wide">💻 パソコンでカルテを書く</span>
                    <span className="tool-label-short">カルテ</span>
                  </button>
                )}
                {!sceneUnavailable && view === 'overview' && (
                  <button type="button" title="屋根を開け閉めする" onClick={toggleRoof}>
                    <span className="tool-label-wide">{roofOpen ? '🏠 屋根を閉じる' : '🏠 屋根を開ける'}</span>
                    <span className="tool-label-short">{roofOpen ? '屋根を閉じる' : '屋根を開く'}</span>
                  </button>
                )}
                {!sceneUnavailable && <button type="button" title="視点を切り替える" onClick={onToggleView}>
                  <span className="tool-label-wide">{view === 'doctor' ? '🏠 全体' : '👤 目線'}</span>
                  <span className="tool-label-short">{view === 'doctor' ? '全体' : '目線'}</span>
                </button>}
                {!sceneUnavailable && <StandToggle view={view} />}
                {phase === 'room' && !sceneUnavailable && <VisualStyleToggle docked />}
              </div>
            </div>
          )}
          {phase === 'room' && help && (
            <section id="controls-guide" className="sb-body panel-guide" aria-label="操作方法">
              <h3>操作方法</h3>
              {sceneUnavailable ? <p>問診・診察はボタンか数字キーで選べます。</p> : <ControlsHelp view={view} />}
              <button type="button" onClick={() => {
                setHelp(false)
                helpToggle.current?.focus()
              }}>閉じる</button>
            </section>
          )}
          <Stepper key={phase} sceneUnavailable={sceneUnavailable} hidden={phase === 'room' && help} />
        </div>
        <p className="disclaimer">
          <span className="dev-badge">開発版（サンプル）</span>
          {DISCLAIMER}
        </p>
      </aside>
    </>
  )
}

/** これまでに分かったこと（読むだけ）。症例データとストアの値だけを使う */
function Reference() {
  const { caseData: c, askedHistory: asked, doneExams: done, soapS, soapO, toggleSoap } = useGame(useShallow((state) => ({
    caseData: state.caseData,
    askedHistory: state.askedHistory,
    doneExams: state.doneExams,
    soapS: state.soapS,
    soapO: state.soapO,
    toggleSoap: state.toggleSoap,
  })))
  const just = useJustPlaced()
  if (!c) return <div className="sb-body" />
  const qs = c.history.filter((h) => asked.includes(h.id)).map((h) => ({ id: h.id, q: h.label, a: h.answer }))
  const es = c.exams.filter((e) => done.includes(e.id)).map((e) => ({ id: e.id, q: e.label, a: e.finding }))
  const isPlaced = (id: string) => soapS.includes(id) || soapO.includes(id)
  const nextId = [...qs, ...es].find((m) => !isPlaced(m.id))?.id
  const card = (m: { id: string; q: string; a: string }) => {
    const where = soapS.includes(m.id) ? 'S' : soapO.includes(m.id) ? 'O' : null
    return (
      <li
        key={m.id}
        draggable
        data-card-id={m.id}
        className={`ref-card${where ? ' placed' : ''}${m.id === nextId ? ' next' : ''}${just?.id === m.id ? ' just-placed' : ''}`}
        onDragStart={(e) => {
          e.dataTransfer.setData(CHART_CARD_TYPE, m.id)
          e.dataTransfer.effectAllowed = 'move'
        }}
      >
        {m.id === nextId && <span className="ref-next">👉 次はこのカード</span>}
        <span className="ref-q">{m.q}</span>
        <span className="ref-a">{m.a}</span>
        <span className="ref-actions" role="group" aria-label={`${m.a} をカルテのどこに入れるか`}>
          {(['S', 'O'] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              className={`ref-put ${sec.toLowerCase()}${where === sec ? ' on' : ''}`}
              aria-pressed={where === sec}
              title={where === sec ? `${sec} から外す` : `${sec}（${sec === 'S' ? '患者さんが話したこと' : '診察で分かったこと'}）に入れる`}
              onClick={() => toggleSoap(sec, m.id)}
            >
              {where === sec ? `✓ ${sec} に入れた` : `${sec} に入れる`}
            </button>
          ))}
        </span>
      </li>
    )
  }
  return (
    <section id="chart-reference" tabIndex={-1} className="sb-body ref" aria-label="これまでに分かったこと">
      <ChartGuide />
      <h3>問診（患者さんの答え）</h3>
      {qs.length === 0 ? <p className="muted">まだ聞いていません</p> : <ul className="ref-list">{qs.map(card)}</ul>}
      <h3>診察で分かったこと</h3>
      {es.length === 0 ? <p className="muted">まだ診察していません</p> : <ul className="ref-list">{es.map(card)}</ul>}
    </section>
  )
}

/** 新しく増えた id を、2秒だけ返す（最初から出ているものは含めない） */
function useFreshIds(ids: string[]) {
  const seen = useRef(new Set(ids))
  const [fresh, setFresh] = useState<string[]>([])
  useEffect(() => {
    const added = ids.filter((id) => !seen.current.has(id))
    seen.current = new Set(ids)
    setFresh(added)
    if (added.length === 0) return
    const t = setTimeout(() => setFresh([]), 2200)
    return () => clearTimeout(t)
  }, [ids])
  return fresh
}

function Stepper({ sceneUnavailable, hidden }: { sceneUnavailable: boolean; hidden: boolean }) {
  const s = useGame(useShallow((state) => ({
    phase: state.phase,
    mode: state.mode,
    caseData: state.caseData,
    askedHistory: state.askedHistory,
    doneExams: state.doneExams,
    soapS: state.soapS,
    soapO: state.soapO,
    assessmentId: state.assessmentId,
    decisionId: state.decisionId,
    setMode: state.setMode,
    ask: state.ask,
    examine: state.examine,
  })))
  const { phase, caseData: c, askedHistory: asked, doneExams: done, soapS, soapO } = s
  const sorted = new Set([...soapS, ...soapO]).size
  const { current, next } = guideFor({
    phase,
    askedCount: asked.length,
    askedTotal: c?.history.length ?? 0,
    examCount: done.length,
    examTotal: c?.exams.length ?? 0,
    memoCount: asked.length + done.length,
    sortedCount: sorted,
    assessmentChosen: s.assessmentId !== null,
    decisionChosen: s.decisionId !== null,
  })
  // 開いている段階：ふだんは「いま」の段階。クリックで開け閉めできる（-1 は全部たたむ）
  // 開く段は、画面（phase）が変わったときだけ「いま」に合わせる。段の完了では勝手に切り替えない
  const [manualExpanded, setExpanded] = useState(current)
  const reviewTarget = useSidebarPreferences((state) => phase === 'result' ? state.reviewTarget : null)
  const expanded = reviewTarget?.step ?? manualExpanded
  const onboardingSeen = useGame((state) => state.onboardingSeen)
  const stepRefs = useRef<(HTMLLIElement | null)[]>([])
  useEffect(() => {
    if (hidden || reviewTarget || (phase === 'room' && !onboardingSeen && expanded === 1)) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    stepRefs.current[expanded]?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'instant' : 'smooth' })
  }, [expanded, hidden, onboardingSeen, phase, reviewTarget])
  useEffect(() => {
    if (!reviewTarget || hidden) return
    const frame = requestAnimationFrame(() => {
      const { step, itemId } = reviewTarget
      const item = itemId ? document.getElementById(`step-${step}-item-${itemId}`) : null
      const target = item ?? document.getElementById(`step-${step}`)
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [hidden, reviewTarget])
  const freshAsked = useFreshIds(asked)
  const freshDone = useFreshIds(done)

  const open = (i: number) => {
    setExpanded(i)
    if (phase === 'room' && STEP_MODE[i] && s.mode !== STEP_MODE[i]) s.setMode(STEP_MODE[i])
  }
  const toggle = (i: number) => {
    if (reviewTarget) useSidebarPreferences.getState().clearReview()
    if (expanded === i) setExpanded(-1)
    else open(i)
  }
  const advance = (i: number, label: string, complete: boolean) => (
    <button type="button" className={`advance${complete ? ' primary' : ''}`} onClick={() => {
      open(i + 1)
      requestAnimationFrame(() => document.getElementById(`step-${i + 1}`)?.focus({ preventScroll: true }))
    }}>
      {complete ? `✓ ${STEPS[i]}おわり → ${label}へ進む` : `${STEPS[i]}をおわる → ${label}へ進む`}
    </button>
  )

  // 患者さんが入ってきて座るまでは、質問・診察を押せない（まだ何もしていない最初の入室のあいだだけ。歩く診察で立っても止めない）
  const patientSeated = usePatientPresence((p) => p.seated)
  // 3D が止まっても進めなくならないよう、診察室に入って20秒たったら座っていなくても押せるようにする
  const [waitedOut, setWaitedOut] = useState(false)
  useEffect(() => {
    if (phase !== 'room' || sceneUnavailable) return
    const timer = setTimeout(() => setWaitedOut(true), 20_000)
    return () => clearTimeout(timer)
  }, [phase, sceneUnavailable])
  const entering = waitingForPatient({
    phase, sceneUnavailable, seated: patientSeated, waitedOut, collectedCount: asked.length + done.length,
  })

  // キーボード：開いている段が問診・診察なら、数字の 1〜9 で上から N 番目を押したことにする
  const keyStep = !hidden && phase === 'room' && !entering && (expanded === 1 || expanded === 2) ? expanded : null
  useEffect(() => {
    if (keyStep === null || !c) return
    const onKey = (e: KeyboardEvent) => {
      if (isEditingTarget(e.target)) return
      const i = numberedOptionIndex(e)
      if (i === null) return
      const item = (keyStep === 1 ? c.history : c.exams)[i]
      if (!item) return
      const { ask, examine } = useGame.getState()
      const choose = keyStep === 1 ? ask : examine
      choose(item.id)
      document.getElementById(`step-${keyStep}-item-${item.id}`)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [keyStep, c])

  const progress = (i: number): string | null => {
    if (i === 1 && c) return `${asked.length}/${c.history.length}`
    if (i === 2 && c) return `${done.length}/${c.exams.length}`
    if (i === 3 && asked.length + done.length > 0) return `${sorted}/${asked.length + done.length}`
    return null
  }

  const body = (i: number) => {
    if (!c) return null
    if (i === 0) return <p className="muted">患者さんの情報を確認します。</p>
    if (i === 1 || i === 2) {
      const interview = i === 1
      const selected = interview ? asked : done
      const fresh = interview ? freshAsked : freshDone
      const items = interview
        ? c.history.map(({ id, label, memo }) => ({ id, label, result: memo }))
        : c.exams.map(({ id, label, finding }) => ({ id, label, result: finding }))
      return (
        <>
          {entering && (
            <p className="entering-note">
              {interview ? '患者さんが入室中です…座ったら質問できます' : '患者さんが入室中です…座ったら診察できます'}
            </p>
          )}
          <ul className="rows">
            {items.map((item, index) => {
              const was = selected.includes(item.id)
              const isFresh = fresh.includes(item.id)
              const id = `step-${i}-item-${item.id}`
              const className = `row${was ? ' done' : ''}${isFresh ? ' fresh' : ''}`
              const content = (
                <>
                  {was ? '✓ ' : ''}{item.label}
                  {was && (
                    <span className="result">
                      → {isFresh && <b className="new-tag">NEW</b>}
                      {item.result}
                    </span>
                  )}
                </>
              )
              const key = index < 9 ? index + 1 : undefined
              return (
                <li key={item.id}>
                  {phase === 'result' ? (
                    <div id={id} className={`${className} review-row`} tabIndex={-1}>{content}</div>
                  ) : (
                    <button
                      id={id}
                      type="button"
                      aria-keyshortcuts={phase === 'room' && !entering && key ? String(key) : undefined}
                      data-item-id={item.id}
                      className={className}
                      disabled={phase !== 'room' || entering}
                      onClick={() => (interview ? s.ask : s.examine)(item.id)}
                    >
                      {phase === 'room' && key && <kbd className="row-key" aria-hidden>{key}</kbd>}
                      {content}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          {phase === 'room' && selected.length > 0 && advance(i, STEPS[i + 1], selected.length === items.length)}
        </>
      )
    }
    if (i === 3)
      return (
        <>
          <p className="muted">
            集めたメモを、S（患者さんが話したこと）と O（診察で分かったこと）に振り分けて、カルテにまとめます。問診・診察の途中でも、パソコンで書けます。
          </p>
          <p className="status">
            S {soapS.length}件・O {soapO.length}件 振り分け済み（メモ {asked.length + done.length}個中 {sorted}個）
          </p>
          <button
            type="button"
            className="primary"
            disabled={phase !== 'room'}
            onClick={() => {
              if (!useDoctor.getState().seated) useDoctor.getState().sit()
              usePc.getState().setOpen(true)
            }}
          >
            パソコンでカルテを書く
          </button>
          {phase === 'room' && expanded === i && !hidden && <ProceedButton className="in-step" />}
        </>
      )
    if (i === 4)
      return (
        <>
          <p className="muted">カルテをもとに、「考えられること（A）」と「次にすること（P）」を選びます。</p>
          {phase === 'room' && expanded === i && !hidden && <ProceedButton className="in-step" />}
          {phase === 'decision' && (
            <p className="status">
              A：{s.assessmentId ? '選択済み' : '未選択'}・P：
              {s.decisionId ? '選択済み' : '未選択'}
            </p>
          )}
        </>
      )
    return <p className="muted">選んだ答えを、正しい進め方と見比べます。</p>
  }

  return (
    <section className="sb-body" aria-label="進み方" hidden={hidden}>
      <ol className="stepper">
        {STEPS.map((label, i) => {
          const state = i < current ? 'done' : i === current ? 'now' : 'todo'
          const isOpen = expanded === i
          const p = progress(i)
          return (
            <li
              key={label}
              ref={(el) => {
                stepRefs.current[i] = el
              }}
              className={`step ${state}${isOpen ? ' open' : ''}`}
              aria-current={i === current ? 'step' : undefined}
            >
              <button type="button" id={`step-${i}`} className="step-head" aria-expanded={isOpen} onClick={() => toggle(i)}>
                <span className="dot">
                  {i + 1}
                  {state === 'done' && <span className="dot-check">✓</span>}
                </span>
                <span className="step-name">{label}</span>
                {p && <span className="step-progress">{p}</span>}
                <span className="chev">{isOpen ? '▾' : '▸'}</span>
              </button>
              {i === current && <p className="next-action">{next}</p>}
              <div className={`step-collapse${isOpen ? ' open' : ''}`} inert={!isOpen} aria-hidden={!isOpen}>
                <div className="step-collapse-inner">
                  <div className="step-body">{body(i)}</div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}


function RoomGuide({ sceneUnavailable }: { sceneUnavailable: boolean }) {
  const seen = useGame((state) => state.onboardingSeen)
  const dismiss = useGame((state) => state.dismissOnboarding)
  if (seen) return null

  return (
    <section className="panel-guide" aria-label="操作と進み方">
      <header className="panel-guide-header">
        <h3>操作と進み方</h3>
        <button type="button" onClick={dismiss}>案内を閉じる</button>
      </header>
      <p>{STEPS.join(' → ')}</p>
      <p>問診・診察は数字キーでも選べます。{!sceneUnavailable && 'ドラッグで見回せます。'}</p>
    </section>
  )
}

function ChartGuide() {
  const seen = useGame((state) => state.tutorialSeen)
  const dismiss = useGame((state) => state.dismissTutorial)
  if (seen) return null

  return (
    <section className="panel-guide" aria-label="カルテの書き方">
      <header className="panel-guide-header">
        <h3 id="chart-guide-heading" tabIndex={-1}>カルテの書き方</h3>
        <button type="button" onClick={dismiss}>案内を閉じる</button>
      </header>
      <ol>
        <li>カードの「S に入れる」「O に入れる」を押すか、欄にドラッグします。</li>
        <li>振り分けたら「判断へ進む」を押します。</li>
      </ol>
      <p>間違えたら「直前の操作を取り消す」か、欄の ✕ を押します。</p>
    </section>
  )
}


function PanelFeedback() {
  const feedback = useGame((state) => state.feedback)
  const version = useGame((state) => state.feedbackVersion)
  if (!feedback) return null

  return (
    <p key={version} className="panel-feedback" aria-hidden="true">
      <strong>{feedback.kind === 'finding' ? '診察所見' : '患者の返答'}</strong> {feedback.text}
    </p>
  )
}
