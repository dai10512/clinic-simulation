import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { useGame, type RoomMode } from '../../application/gameStore'
import { guideFor, STEPS } from '../../application/guide'
import { useDoctor, usePc } from '../scene/doctorState'
import type { ViewMode } from '../scene/ClinicScene'
import { usePatientPresence } from '../scene/patientPresence'
import { useRoof } from '../scene/roofState'
import { ControlsHelp } from './ControlsHelp'
import { ProceedButton, useJustPlaced, useUnsortedCount } from './ProceedButton'
import { StandToggle } from './StandToggle'

export const DISCLAIMER = '学習用の簡略化で、医療行為の判断には使わないでください'

/** サイドバーをたたんでいるか（3D の画面を広く見たいとき用） */
export const useSidebarCollapsed = create<{ collapsed: boolean; toggle: () => void }>((set) => ({
  collapsed: false,
  toggle: () => set((s) => ({ collapsed: !s.collapsed })),
}))

/** 段階 → 診察室の mode（問診・診察・カルテの3つだけ対応） */
const STEP_MODE: Record<number, RoomMode> = {
  1: 'interview',
  2: 'exam',
  3: 'chart',
}

/** 左のサイドバー：進み方の一覧（アコーディオン）。操作・結果・メモは、各段階の中に出す */
export function Sidebar({ view, onToggleView }: { view: ViewMode; onToggleView: () => void }) {
  const [help, setHelp] = useState(false)
  const phase = useGame((s) => s.phase)
  const pc = usePc((s) => s.open)
  const roofOpen = useRoof((s) => s.open)
  const toggleRoof = useRoof((s) => s.toggle)
  const collapsed = useSidebarCollapsed((s) => s.collapsed)
  const toggleCollapsed = useSidebarCollapsed((s) => s.toggle)

  // タイトル画面では、中身が空なので出さない（注意書きはタイトルのカードにある）
  if (phase === 'title') return null

  if (collapsed) {
    return (
      <>
        <aside key="collapsed" className="sidebar collapsed" aria-label="サイドバー（たたんでいます）">
          <button type="button" className="sb-collapse" aria-expanded={false} onClick={toggleCollapsed}>
            ☰ メニューを開く
          </button>
          <p className="disclaimer">
            <span className="dev-badge">開発版（サンプル）</span>
            {DISCLAIMER}
          </p>
        </aside>
        <StandToggle view={view} />
      </>
    )
  }

  // パソコンを使っているあいだは、サイドバーを「カルテを書くときの見返し」にする
  if (pc) {
    return (
      <aside key="pc" className="sidebar pc-ref" aria-label="見返し">
        <header className="sb-head">
          <h1>カルテを書く：見返し</h1>
          <button type="button" className="sb-collapse" title="カルテの書き方をもう一度見る" onClick={() => useGame.setState({ tutorialSeen: false })}>
            ？ 書き方
          </button>
          <button type="button" className="sb-collapse" aria-expanded onClick={toggleCollapsed} title="サイドバーをたたむ">
            ◀
          </button>
        </header>
        <PcStage />
        <Reference />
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
          <button type="button" className="sb-collapse" aria-expanded onClick={toggleCollapsed} title="サイドバーをたたむ">
            ◀
          </button>
        </header>
        <div className="sb-head sb-tools-row">
          <div className="sb-tools">
            <button type="button" aria-expanded={help} title="操作方法" onClick={() => setHelp(!help)}>
              ？
            </button>
            {phase === 'room' && (
              <button
                type="button"
                title="問診・診察の途中でも、パソコンでカルテを書けます"
                onClick={() => {
                  if (!useDoctor.getState().seated) useDoctor.getState().sit()
                  usePc.getState().setOpen(true)
                }}
              >
                💻 パソコンでカルテを書く
              </button>
            )}
            {view === 'overview' && (
              <button type="button" title="屋根を開け閉めする" onClick={toggleRoof}>
                {roofOpen ? '🏠 屋根を閉じる' : '🏠 屋根を開ける'}
              </button>
            )}
            <button type="button" title="視点を切り替える" onClick={onToggleView}>
              {view === 'doctor' ? '🏠 全体' : '👤 目線'}
            </button>
          </div>
          {help && (
            <div className="help-pop" role="dialog" aria-label="操作方法">
              <h3>操作方法</h3>
              <ControlsHelp view={view} />
              <button type="button" onClick={() => setHelp(false)}>
                閉じる
              </button>
            </div>
          )}
        </div>
        <Stepper />
        <p className="disclaimer">
          <span className="dev-badge">開発版（サンプル）</span>
          {DISCLAIMER}
        </p>
      </aside>
      <StandToggle view={view} />
    </>
  )
}

/** パソコンを使っているあいだ、サイドバーの上に出し続ける「いまの段階」 */
function PcStage() {
  const { total, sorted } = useUnsortedCount()
  return (
    <p className="pc-stage" role="status">
      <span className="pc-stage-no">4</span> カルテ{' '}
      <b>
        {sorted}/{total}
      </b>
    </p>
  )
}

/** これまでに分かったこと（読むだけ）。症例データとストアの値だけを使う */
function Reference() {
  const { caseData: c, askedHistory: asked, doneExams: done, soapS, soapO, toggleSoap } = useGame()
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
          e.dataTransfer.setData('text/plain', m.id)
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
    <section className="sb-body ref" aria-label="これまでに分かったこと">
      <p className="muted">
        カードの <b>S に入れる</b>（患者さんが話したこと）か <b>O に入れる</b>（診察で分かったこと）を押すと、カルテに入ります。画面の欄へドラッグしても入れられます。
      </p>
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

function Stepper() {
  const s = useGame()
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
  const [expanded, setExpanded] = useState(current)
  useEffect(() => setExpanded(current), [phase]) // eslint-disable-line react-hooks/exhaustive-deps
  const stepRefs = useRef<(HTMLLIElement | null)[]>([])
  useEffect(() => {
    stepRefs.current[expanded]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [expanded])
  const freshAsked = useFreshIds(asked)
  const freshDone = useFreshIds(done)

  const open = (i: number) => {
    setExpanded(i)
    if (phase === 'room' && STEP_MODE[i] && s.mode !== STEP_MODE[i]) s.setMode(STEP_MODE[i])
  }
  const toggle = (i: number) => (expanded === i ? setExpanded(-1) : open(i))
  const advance = (i: number, label: string, complete: boolean) => (
    <button type="button" className={`advance${complete ? ' primary' : ''}`} onClick={() => open(i + 1)}>
      {complete ? `✓ ${STEPS[i]}おわり → ${label}へ進む` : `${STEPS[i]}をおわる → ${label}へ進む`}
    </button>
  )

  // 患者さんが入ってきて座るまでは、質問・診察を押せない（まだ何もしていない最初の入室のあいだだけ。歩く診察で立っても止めない）
  const patientSeated = usePatientPresence((p) => p.seated)
  // 3D が止まっても進めなくならないよう、診察室に入って20秒たったら座っていなくても押せるようにする
  const [waitedOut, setWaitedOut] = useState(false)
  useEffect(() => {
    if (phase !== 'room') return
    const t = setTimeout(() => setWaitedOut(true), 20000)
    return () => {
      clearTimeout(t)
      setWaitedOut(false)
    }
  }, [phase])
  const entering = phase === 'room' && !patientSeated && !waitedOut && asked.length === 0 && done.length === 0

  // キーボード：開いている段が問診・診察なら、数字の 1〜9 で上から N 番目を押したことにする
  const keyStep = phase === 'room' && !entering && (expanded === 1 || expanded === 2) ? expanded : null
  useEffect(() => {
    if (keyStep === null || !c) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      const t = e.target as HTMLElement | null
      // 文字を打つ欄だけは奪わない（チェックボックス・ラジオにフォーカスが残っていても数字キーは効かせる）
      const typing = t instanceof HTMLInputElement ? !['checkbox', 'radio', 'button'].includes(t.type) : false
      if (t && (typing || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      const m = /^Digit([1-9])$/.exec(e.code)
      if (!m) return
      const i = Number(m[1]) - 1
      const { ask, examine } = useGame.getState()
      if (keyStep === 1 && c.history[i]) ask(c.history[i].id)
      else if (keyStep === 2 && c.exams[i]) examine(c.exams[i].id)
      else return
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
    if (i === 1)
      return (
        <>
          {entering && <p className="entering-note">患者さんが入室中です…座ったら質問できます</p>}
          <ul className="rows">
            {c.history.map((h, idx) => {
              const was = asked.includes(h.id)
              return (
                <li key={h.id}>
                  <button
                    type="button"
                    data-item-id={h.id}
                    className={`row${was ? ' done' : ''}${freshAsked.includes(h.id) ? ' fresh' : ''}`}
                    disabled={phase !== 'room' || entering}
                    onClick={() => s.ask(h.id)}
                  >
                    {idx < 9 && <kbd className="row-key" aria-hidden>{idx + 1}</kbd>}
                    {was ? '✓ ' : ''}
                    {h.label}
                    {was && (
                      <span className="result">
                        → {freshAsked.includes(h.id) && <b className="new-tag">NEW</b>}
                        {h.memo}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
          {asked.length > 0 && advance(1, '診察', asked.length === c.history.length)}
        </>
      )
    if (i === 2)
      return (
        <>
          <ul className="rows">
            {c.exams.map((e, idx) => {
              const was = done.includes(e.id)
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    data-item-id={e.id}
                    className={`row${was ? ' done' : ''}${freshDone.includes(e.id) ? ' fresh' : ''}`}
                    disabled={phase !== 'room' || entering}
                    onClick={() => s.examine(e.id)}
                  >
                    {idx < 9 && <kbd className="row-key" aria-hidden>{idx + 1}</kbd>}
                    {was ? '✓ ' : ''}
                    {e.label}
                    {was && (
                      <span className="result">
                        → {freshDone.includes(e.id) && <b className="new-tag">NEW</b>}
                        {e.finding}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
          {done.length > 0 && advance(2, 'カルテ', done.length === c.exams.length)}
        </>
      )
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
          {phase === 'room' && <ProceedButton className="in-step" />}
        </>
      )
    if (i === 4)
      return (
        <>
          <p className="muted">カルテをもとに、「考えられること（A）」と「次にすること（P）」を選びます。</p>
          {phase === 'room' && (
            <ProceedButton className="in-step" />
          )}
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
    <section className="sb-body" aria-label="進み方">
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
              <button type="button" className="step-head" aria-expanded={isOpen} onClick={() => toggle(i)}>
                <span className="dot">
                  {i + 1}
                  {state === 'done' && <span className="dot-check">✓</span>}
                </span>
                <span className="step-name">{label}</span>
                {p && <span className="step-progress">{p}</span>}
                <span className="chev">{isOpen ? '▾' : '▸'}</span>
              </button>
              {i === current && <p className="next-action">{next}</p>}
              <div className={`step-collapse${isOpen ? ' open' : ''}`} aria-hidden={!isOpen}>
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
