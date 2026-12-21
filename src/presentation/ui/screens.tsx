import { useEffect, useMemo } from 'react'
import { useGame } from '../../application/gameStore'
import { useSidebarPreferences } from './sidebarState'
import { useDoctor, usePc } from '../scene/doctorState'
import { STEPS } from '../../application/guide'
import { canUseShortcut, numberedOptionIndex } from '../../application/shortcuts'
import { isEditingTarget } from './shortcutTargets'
import { review } from '../../domain/scoring'

/** 1. タイトル・症例選択 */
export function TitleScreen() {
  const cases = useGame((s) => s.cases)
  const startCase = useGame((s) => s.startCase)
  const bestScores = useGame((s) => s.bestScores)
  return (
    <div className="overlay">
      <div className="card title-card">
        <div className="title-brand">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={48} height={48} />
          <h2>クリニック診察シミュレーション</h2>
        </div>
        <p>あなたは脳神経内科クリニック（架空）の医師です。症例を選んでください。</p>
        <p className="warning">
          <span className="dev-badge">開発版（サンプル）</span>
          学習用の簡略化で、医療行為の判断には使わないでください。
        </p>
        <ul className="case-list">
          {cases.map((c, i) => {
            const best = bestScores[c.id]
            return (
              <li key={c.id} className="case-item">
                <button type="button" className="primary case-btn" aria-describedby={`case-status-${i}`} onClick={() => startCase(c)}>
                  <span className="case-no">症例 {i + 1}</span>
                  <span className="case-title">{c.title}</span>
                  <span className="case-meta">
                    {c.patient.age}歳 {c.patient.sex}・主訴「{c.patient.chiefComplaint}」
                  </span>
                </button>
                <span id={`case-status-${i}`} className="case-status">
                  {best ? (
                    <span className={`badge best${best.score === best.max ? ' perfect' : ''}`}>
                      {best.score === best.max ? '🏆' : '✅'} 最高 {best.score}/{best.max} 点
                    </span>
                  ) : (
                    <span className="badge new">🆕 未挑戦</span>
                  )}
                  {c.reviewedBy === null && <span className="badge">医師の監修前</span>}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/** 2. 受付の患者カード */
export function ReceptionCard() {
  const c = useGame((s) => s.caseData)
  const enterRoom = useGame((s) => s.enterRoom)
  if (!c) return null
  return (
    <div className="overlay">
      <div className="card">
        <h2>受付</h2>
        <dl className="patient-card">
          <dt>名前</dt>
          <dd>{c.patient.name}</dd>
          <dt>年齢</dt>
          <dd>{c.patient.age}歳</dd>
          <dt>性別</dt>
          <dd>{c.patient.sex}</dd>
          <dt>主訴</dt>
          <dd>「{c.patient.chiefComplaint}」</dd>
        </dl>
        <button type="button" className="primary" onClick={enterRoom}>
          診察室に呼ぶ
        </button>
      </div>
    </div>
  )
}

// 医師の移動（W A S D・R・F）と立ち上がり（E）に重ならない列
const P_KEYS = ['Z', 'X', 'C', 'V', 'B', 'N']

/** 7. 判断（考えられること・次にすること） */
export function DecisionScreen() {
  const c = useGame((s) => s.caseData)
  const assessmentId = useGame((s) => s.assessmentId)
  const decisionId = useGame((s) => s.decisionId)
  const setAssessment = useGame((s) => s.setAssessment)
  const setDecision = useGame((s) => s.setDecision)
  const submit = useGame((s) => s.submit)
  const backToRoom = useGame((s) => s.backToRoom)
  const soapS = useGame((s) => s.soapS)
  const soapO = useGame((s) => s.soapO)
  // キーボードでも選べる：① は 1〜9、② は Z・X・C…、Enter で答え合わせ
  useEffect(() => {
    if (!c) return
    const onKey = (e: KeyboardEvent) => {
      if (!canUseShortcut(e) || isEditingTarget(e.target)) return
      const index = numberedOptionIndex(e)
      const assessment = index !== null ? c.assessment[index] : undefined
      const plan = c.decision[P_KEYS.findIndex((key) => e.code === `Key${key}`)]
      if (assessment) {
        setAssessment(assessment.id)
      } else if (plan) {
        setDecision(plan.id)
      } else if (e.key === 'Enter' && !(e.target instanceof HTMLElement && e.target.closest('button, a, summary'))) {
        const state = useGame.getState()
        if (!state.assessmentId || !state.decisionId) return
        submit()
      } else {
        return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [c, setAssessment, setDecision, submit])
  if (!c) return null
  const memoText = (id: string) =>
    c.history.find((h) => h.id === id)?.memo ?? c.exams.find((e) => e.id === id)?.finding ?? id
  const hint = !assessmentId && !decisionId ? '① と ② を1つずつ選んでください' : !assessmentId ? 'あと ① 考えられること を選んでください' : !decisionId ? 'あと ② 次にすること を選んでください' : '選び終わりました。Enter でも答え合わせできます'
  return (
    <div className="overlay">
      <div className="card wide scroll">
        <h2>
          判断 <span className="decision-patient">{c.patient.name}・{c.patient.age}歳 {c.patient.sex}・主訴「{c.patient.chiefComplaint}」</span>
        </h2>
        <div className="soap-summary" aria-label="書いたカルテ（S・O）">
          <div>
            <h4>
              <b>S</b> 患者さんが話したこと
            </h4>
            {soapS.length === 0 ? <p className="empty">なし</p> : <ul>{soapS.map((id) => <li key={id}>{memoText(id)}</li>)}</ul>}
          </div>
          <div>
            <h4>
              <b>O</b> 診察で分かったこと
            </h4>
            {soapO.length === 0 ? <p className="empty">なし</p> : <ul>{soapO.map((id) => <li key={id}>{memoText(id)}</li>)}</ul>}
          </div>
        </div>
        <p className="decision-intro">カルテの S・O をもとに、次の順で2つ選びます。選び終わったら「答え合わせ」を押します。<span className="muted">（キーボードなら ① は数字、② は Z・X・C…、Enter で答え合わせ）</span></p>
        <div className="decision-grid">
        <fieldset>
          <legend>① 考えられること（A）</legend>
          <p className="muted">集めた情報から、いちばんありそうなものを1つ選びます。</p>
          {c.assessment.map((a, i) => (
            <label key={a.id} className={`choice${assessmentId === a.id ? ' selected' : ''}`}>
              <input
                type="radio"
                name="assessment"
                aria-keyshortcuts={i < 9 ? String(i + 1) : undefined}
                checked={assessmentId === a.id}
                onChange={() => setAssessment(a.id)}
              />
              <span>{a.label}</span>
              {i < 9 && <kbd className="choice-key" aria-hidden>{i + 1}</kbd>}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>② 次にすること（P）</legend>
          <p className="muted">この患者さんへの、これからの進め方を1つ選びます。</p>
          {c.decision.map((d, i) => (
            <label key={d.id} className={`choice${decisionId === d.id ? ' selected' : ''}`}>
              <input
                type="radio"
                name="decision"
                aria-keyshortcuts={P_KEYS[i]}
                checked={decisionId === d.id}
                onChange={() => setDecision(d.id)}
              />
              <span>{d.label}</span>
              {P_KEYS[i] && <kbd className="choice-key" aria-hidden>{P_KEYS[i]}</kbd>}
            </label>
          ))}
        </fieldset>
        </div>
        <div className="actions decision-actions">
          <p className={`decision-hint${assessmentId && decisionId ? ' ready' : ''}`} role="status">
            {assessmentId && decisionId ? '✅ ' : '👉 '}
            {hint}
          </p>
          <button type="button" onClick={() => {
            backToRoom()
            useSidebarPreferences.getState().setCollapsed('room', false)
            if (!useDoctor.getState().seated) useDoctor.getState().sit()
            usePc.getState().setOpen(true)
          }}>
            カルテに戻る
          </button>
          <button type="button" className="primary" disabled={!assessmentId || !decisionId} onClick={submit}>
            ③ 答え合わせ
          </button>
        </div>
      </div>
    </div>
  )
}

/** 7〜8. 答え合わせと結果 */
export function ResultScreen() {
  const s = useGame()
  const c = s.caseData
  const r = useMemo(() => (c ? review(c, s) : null), [c, s])
  useEffect(() => () => useSidebarPreferences.getState().clearReview(), [])
  if (!c || !r) return null

  const labelOf = (id: string) =>
    c.history.find((h) => h.id === id)?.memo ?? c.exams.find((e) => e.id === id)?.finding ?? id
  const chosenDecision = c.decision.find((d) => d.id === s.decisionId)
  const correctDecision = c.decision.find((d) => d.correct)
  const chosenAssessment = c.assessment.find((a) => a.id === s.assessmentId)
  const correctAssessment = c.assessment.find((a) => a.correct)
  const chartIssues = r.soapSMissing.length + r.soapSExtra.length + r.soapOMissing.length + r.soapOExtra.length
  const groups = [
    { id: 'assessment', label: '考えられること', issues: Number(!r.assessmentCorrect) },
    { id: 'decision', label: '次にすること', issues: Number(!r.decisionCorrect) },
    { id: 'history', label: STEPS[1], issues: r.missedHistory.length },
    { id: 'exams', label: STEPS[2], issues: r.missedExams.length },
    { id: 'chart', label: STEPS[3], issues: chartIssues },
  ]
  const openReview = (id: string) => {
    const section = document.getElementById(`review-${id}`)
    if (section instanceof HTMLDetailsElement) {
      section.open = true
      section.querySelector('summary')?.focus({ preventScroll: true })
      section.scrollIntoView({ block: 'nearest' })
    }
  }
  const stepLink = (step: number, itemId?: string) => (
    <> <a href={`#step-${step}`} onClick={(event) => {
      event.preventDefault()
      useSidebarPreferences.getState().revealReview(step, itemId)
    }}>{step + 1}. {STEPS[step]}</a></>
  )
  // まだ満点を取っていない症例のうち、今の症例の次にあるもの
  const idx = s.cases.findIndex((x) => x.id === c.id)
  const order = [...s.cases.slice(idx + 1), ...s.cases.slice(0, idx)]
  const next = order.find((x) => { const b = s.bestScores[x.id]; return !b || b.score < b.max }) ?? null

  return (
    <div className="overlay">
      <div className="card wide result-card">
        <div className="result-body">
          <h2>
            答え合わせ{' '}
            <span className="score">
              {r.score} / {r.maxScore} 点（仮の点数）
            </span>
          </h2>

          <div className="result-overview">
            {[true, false].map((correct) => {
              const matching = groups.filter(({ issues }) => (issues === 0) === correct)
              return (
                <section key={String(correct)}>
                  <h3>{correct ? 'できたこと' : '見直すこと'}</h3>
                  {matching.length === 0 ? <p>ありません。</p> : (
                    <ul>
                      {matching.map(({ id, label, issues }) => (
                        <li key={id}>
                          <a href={`#review-${id}`} onClick={(event) => {
                            event.preventDefault()
                            openReview(id)
                          }}>
                            {label}{issues > 0 && `（${issues}件）`}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}
          </div>
          <details id="review-assessment">
            <summary><span>5. {STEPS[4]} · </span>{r.assessmentCorrect ? '✅' : '❌'} 考えられること</summary>
            <p>
              あなたの答え：{chosenAssessment?.label}
              <br />
              答え：{correctAssessment?.label} {!r.assessmentCorrect && stepLink(4)}
            </p>

          </details>
          <details id="review-decision">
            <summary><span>5. {STEPS[4]} · </span>{r.decisionCorrect ? '✅' : '❌'} 次にすること</summary>
            <p>
              あなたの答え：{chosenDecision?.label}
              <br />
              答え：{correctDecision?.label} {!r.decisionCorrect && stepLink(4)}
            </p>
            {chosenDecision?.explanation && <p className="explanation">{chosenDecision.explanation}</p>}
            {!r.decisionCorrect && correctDecision?.explanation && (
              <p className="explanation">{correctDecision.explanation}</p>
            )}

          </details>
          <details id="review-history">
            <summary><span>2. {STEPS[1]} · </span>{r.missedHistory.length === 0 ? '✅' : '⚠️'} 聞き逃した質問</summary>
            {r.missedHistory.length === 0 ? (
              <p>ありません。</p>
            ) : (
              <ul>
                {r.missedHistory.map((h) => (
                  <li key={h.id}>
                    {h.label}
                    {stepLink(1, h.id)}
                    {h.why && <span className="why">（なぜ大事か：{h.why}）</span>}
                  </li>
                ))}
              </ul>
            )}

          </details>
          <details id="review-exams">
            <summary><span>3. {STEPS[2]} · </span>{r.missedExams.length === 0 ? '✅' : '⚠️'} やらなかった診察</summary>
            {r.missedExams.length === 0 ? (
              <p>ありません。</p>
            ) : (
              <ul>
                {r.missedExams.map((e) => (
                  <li key={e.id}>
                    {e.label}：{e.finding}
                    {stepLink(2, e.id)}
                    {e.why && <span className="why">（なぜ大事か：{e.why}）</span>}
                  </li>
                ))}
              </ul>
            )}

          </details>
          <details id="review-chart">
            <summary><span>4. {STEPS[3]} · </span>{chartIssues === 0 ? '✅' : '⚠️'} カルテ（S・O）</summary>
            {chartIssues === 0 && r.soapONormal.length === 0 && <p>ありません。</p>}
            <ul>
              {r.soapSMissing.map((id) => (
                <li key={`sm-${id}`}>S に入れたいもの：{labelOf(id)}{stepLink(3)}</li>
              ))}
              {r.soapSExtra.map((id) => (
                <li key={`se-${id}`}>S には入れないもの：{labelOf(id)}{stepLink(3)}</li>
              ))}
              {r.soapOMissing.map((id) => (
                <li key={`om-${id}`}>O に入れたいもの：{labelOf(id)}{stepLink(3)}</li>
              ))}
              {r.soapOExtra.map((id) => (
                <li key={`oe-${id}`}>O には入れないもの：{labelOf(id)}{stepLink(3)}</li>
              ))}
              {r.soapONormal.map((id) => (
                <li key={`on-${id}`}>O に入れてもよいもの（正常の所見。減点なし）：{labelOf(id)}</li>
              ))}
            </ul>
          </details>
        </div>

        <div className="actions result-actions">
          <button type="button" onClick={s.backToTitle}>
            タイトルへ
          </button>
          <button type="button" className={next ? '' : 'primary'} onClick={() => s.startCase(c)}>
            もう一度遊ぶ
          </button>
          {next && (
            <button type="button" className="primary" onClick={() => s.startCase(next)}>
              次の症例へ ▶
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
