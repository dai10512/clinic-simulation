import { useState } from 'react'
import { useGame } from '../../application/gameStore'

/**
 * 6. カルテ（SOAP）。メモを S（患者の話）と O（診察で見たこと）に振り分けてまとめる。
 * A・P は次の「判断」で選ぶ。
 */
export function ChartPanel() {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  const done = useGame((s) => s.doneExams)
  const soapS = useGame((s) => s.soapS)
  const soapO = useGame((s) => s.soapO)
  const toggleSoap = useGame((s) => s.toggleSoap)
  const goDecision = useGame((s) => s.goDecision)
  const placeSoap = useGame((s) => s.placeSoap)
  const [over, setOver] = useState<'S' | 'O' | null>(null)
  // 見返しのカードをドロップして振り分ける（チェックボックスでも同じことができる）
  const dropProps = (section: 'S' | 'O') => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      setOver(section)
    },
    onDragLeave: () => setOver((o) => (o === section ? null : o)),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      setOver(null)
      const id = e.dataTransfer.getData('text/plain')
      if (id) placeSoap(section, id)
    },
  })
  if (!c) return null

  const memos = [
    ...asked.map((id) => ({ id, text: c.history.find((h) => h.id === id)?.memo ?? id })),
    ...done.map((id) => ({ id, text: c.exams.find((e) => e.id === id)?.finding ?? id })),
  ]
  const textOf = (id: string) => memos.find((m) => m.id === id)?.text ?? id
  const unsorted = memos.filter((m) => !soapS.includes(m.id) && !soapO.includes(m.id))

  return (
    <div className="chart">
      <h3>カルテ（SOAP）</h3>
      <p className="chart-goal">メモを S（患者の話）と O（診察で見たこと）に振り分けて、カルテにまとめます。</p>

      <div className="soap-boxes" aria-label="カルテの4つの欄">
        <section className={`soap-box s${over === 'S' ? ' drop-over' : ''}`} data-drop="S" {...dropProps('S')}>
          <h4>
            <b>S</b> 患者の話
          </h4>
          {soapS.length === 0 ? (
            <p className="empty">左のカードをここへドラッグ（または下の S にチェック）</p>
          ) : (
            <ul>
              {soapS.map((id) => (
                <li key={id}>{textOf(id)}</li>
              ))}
            </ul>
          )}
        </section>
        <section className={`soap-box o${over === 'O' ? ' drop-over' : ''}`} data-drop="O" {...dropProps('O')}>
          <h4>
            <b>O</b> 診察で見たこと
          </h4>
          {soapO.length === 0 ? (
            <p className="empty">左のカードをここへドラッグ（または下の O にチェック）</p>
          ) : (
            <ul>
              {soapO.map((id) => (
                <li key={id}>{textOf(id)}</li>
              ))}
            </ul>
          )}
        </section>
        <section className="soap-box later">
          <h4>
            <b>A</b> 考えられること
          </h4>
          <p className="empty">次の『判断』で選びます</p>
        </section>
        <section className="soap-box later">
          <h4>
            <b>P</b> 次にすること
          </h4>
          <p className="empty">次の『判断』で選びます</p>
        </section>
      </div>

      {memos.length === 0 ? (
        <p className="muted">まだメモがありません。「問診」と「診察」で、先に情報を集めましょう。</p>
      ) : (
        <table className="soap-table">
          <thead>
            <tr>
              <th>メモ</th>
              <th title="S：患者の話">S</th>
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

      {memos.length > 0 && (
        <p className="chart-status" role="status">
          {unsorted.length === 0
            ? '✅ すべてのメモを振り分けました。判断へ進めます。'
            : `⚠️ まだ振り分けていないメモが${unsorted.length}個あります。（S ${soapS.length}件・O ${soapO.length}件）`}
        </p>
      )}
      <button type="button" className="primary" onClick={goDecision}>
        判断へ進む
      </button>
    </div>
  )
}
