import { useGame } from '../../application/gameStore'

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
