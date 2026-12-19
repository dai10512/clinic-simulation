import { useMemo } from 'react'
import { useGame } from '../../application/gameStore'
import { review } from '../../domain/scoring'

/** 1. タイトル・症例選択 */
export function TitleScreen() {
  const cases = useGame((s) => s.cases)
  const startCase = useGame((s) => s.startCase)
  return (
    <div className="overlay">
      <div className="card">
        <div className="title-brand">
          <img src="/favicon.svg" alt="" width={48} height={48} />
          <h2>クリニック診察シミュレーション</h2>
        </div>
        <p>あなたは脳神経内科クリニック（架空）の医師です。症例を選んでください。</p>
        <p className="warning">
          <span className="dev-badge">開発版（サンプル）</span>
          学習用の簡略化で、医療行為の判断には使わないでください。
        </p>
        <ul className="case-list">
          {cases.map((c) => (
            <li key={c.id}>
              <button type="button" className="primary" onClick={() => startCase(c)}>
                {c.title}
              </button>
              {c.reviewedBy === null && <span className="badge">医師の監修前</span>}
            </li>
          ))}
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
  if (!c) return null
  const memoText = (id: string) =>
    c.history.find((h) => h.id === id)?.memo ?? c.exams.find((e) => e.id === id)?.finding ?? id
  return (
    <div className="overlay">
      <div className="card wide scroll">
        <h2>判断</h2>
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
        <p className="decision-intro">カルテの S・O をもとに、次の順で2つ選びます。選び終わったら「答え合わせ」を押します。</p>
        <fieldset>
          <legend>① 考えられること（A）</legend>
          <p className="muted">集めた情報から、いちばんありそうなものを1つ選びます。</p>
          {c.assessment.map((a) => (
            <label key={a.id} className={`choice${assessmentId === a.id ? ' selected' : ''}`}>
              <input
                type="radio"
                name="assessment"
                checked={assessmentId === a.id}
                onChange={() => setAssessment(a.id)}
              />
              <span>{a.label}</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>② 次にすること（P）</legend>
          <p className="muted">この患者さんへの、これからの進め方を1つ選びます。</p>
          {c.decision.map((d) => (
            <label key={d.id} className={`choice${decisionId === d.id ? ' selected' : ''}`}>
              <input type="radio" name="decision" checked={decisionId === d.id} onChange={() => setDecision(d.id)} />
              <span>{d.label}</span>
            </label>
          ))}
        </fieldset>
        <div className="actions decision-actions">
          <button type="button" onClick={backToRoom}>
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
  if (!c || !r) return null

  const labelOf = (id: string) =>
    c.history.find((h) => h.id === id)?.memo ?? c.exams.find((e) => e.id === id)?.finding ?? id
  const chosenDecision = c.decision.find((d) => d.id === s.decisionId)
  const correctDecision = c.decision.find((d) => d.correct)
  const correctAssessment = c.assessment.find((a) => a.correct)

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

        <h3>{r.assessmentCorrect ? '✅' : '❌'} 考えられること</h3>
        <p>答え：{correctAssessment?.label}</p>

        <h3>{r.decisionCorrect ? '✅' : '❌'} 次にすること</h3>
        <p>
          あなたの答え：{chosenDecision?.label}
          <br />
          答え：{correctDecision?.label}
        </p>
        {chosenDecision?.explanation && <p className="explanation">{chosenDecision.explanation}</p>}
        {!r.decisionCorrect && correctDecision?.explanation && (
          <p className="explanation">{correctDecision.explanation}</p>
        )}

        <h3>{r.missedHistory.length === 0 ? '✅' : '⚠️'} 聞き逃した質問</h3>
        {r.missedHistory.length === 0 ? (
          <p>ありません。</p>
        ) : (
          <ul>
            {r.missedHistory.map((h) => (
              <li key={h.id}>
                {h.label}
                {h.why && <span className="why">（なぜ大事か：{h.why}）</span>}
              </li>
            ))}
          </ul>
        )}

        <h3>{r.missedExams.length === 0 ? '✅' : '⚠️'} やらなかった診察</h3>
        {r.missedExams.length === 0 ? (
          <p>ありません。</p>
        ) : (
          <ul>
            {r.missedExams.map((e) => (
              <li key={e.id}>
                {e.label}：{e.finding}
                {e.why && <span className="why">（なぜ大事か：{e.why}）</span>}
              </li>
            ))}
          </ul>
        )}

        <h3>
          {r.soapSMissing.length + r.soapSExtra.length + r.soapOMissing.length + r.soapOExtra.length === 0
            ? '✅'
            : '⚠️'}{' '}
          カルテ（S・O）
        </h3>
        <ul>
          {r.soapSMissing.map((id) => (
            <li key={`sm-${id}`}>S に入れたいもの：{labelOf(id)}</li>
          ))}
          {r.soapSExtra.map((id) => (
            <li key={`se-${id}`}>S には入れないもの：{labelOf(id)}</li>
          ))}
          {r.soapOMissing.map((id) => (
            <li key={`om-${id}`}>O に入れたいもの：{labelOf(id)}</li>
          ))}
          {r.soapOExtra.map((id) => (
            <li key={`oe-${id}`}>O には入れないもの：{labelOf(id)}</li>
          ))}
          {r.soapONormal.map((id) => (
            <li key={`on-${id}`}>O に入れてもよいもの（正常の所見。減点なし）：{labelOf(id)}</li>
          ))}
        </ul>
        </div>

        <div className="actions result-actions">
          <button type="button" onClick={s.backToTitle}>
            タイトルへ
          </button>
          <button type="button" className="primary" onClick={() => s.startCase(c)}>
            もう一度遊ぶ
          </button>
        </div>
      </div>
    </div>
  )
}
