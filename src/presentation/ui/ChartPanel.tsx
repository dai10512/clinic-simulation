import { useState } from 'react'
import { useGame } from '../../application/gameStore'
import { ProceedButton, useJustPlaced, useUnsortedCount } from './ProceedButton'

/**
 * 6. カルテ（SOAP）。メモを S（患者さんが話したこと）と O（診察で分かったこと）に振り分けてまとめる。
 * 主な方法は、左の見返しのカードをドラッグ。チェックボックスは、ドラッグしにくいとき用。
 * A・P は次の「判断」で選ぶ。
 */
export function ChartPanel() {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  const done = useGame((s) => s.doneExams)
  const soapS = useGame((s) => s.soapS)
  const soapO = useGame((s) => s.soapO)
  const toggleSoap = useGame((s) => s.toggleSoap)
  const placeSoap = useGame((s) => s.placeSoap)
  const { total, sorted, unsorted } = useUnsortedCount()
  const just = useJustPlaced()
  const [over, setOver] = useState<'S' | 'O' | null>(null)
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
  const pct = total === 0 ? 0 : Math.round((sorted / total) * 100)

  const box = (section: 'S' | 'O', title: string, hint: string, ids: string[]) => (
    <section
      className={`soap-box ${section.toLowerCase()}${over === section ? ' drop-over' : ''}${just?.section === section ? ' just-dropped' : ''}`}
      data-drop={section}
      {...dropProps(section)}
    >
      <h4>
        <b>{section}</b> {title}
      </h4>
      <p className="box-hint">{hint}</p>
      {ids.length === 0 ? (
        <p className="empty">ここへカードをドラッグ</p>
      ) : (
        <ul>
          {ids.map((id) => (
            <li key={id} className={just?.id === id ? 'just-placed' : undefined}>
              {textOf(id)}
            </li>
          ))}
        </ul>
      )}
    </section>
  )

  return (
    <div className="chart">
      <h3>カルテ（SOAP）</h3>
      <div className="chart-progress" role="status" aria-label="振り分けの進み具合">
        <div className="chart-progress-text">
          <b>
            {sorted}/{total}
          </b>{' '}
          振り分け済み
          {total > 0 && unsorted === 0 && <span className="all-done"> ✅ 全部できました</span>}
        </div>
        <div className="chart-progress-bar" aria-hidden="true">
          <div style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="soap-boxes" aria-label="カルテの欄">
        {box('S', '患者さん', '患者さんが話したこと', soapS)}
        {box('O', '診察', '診察で分かったこと', soapO)}
      </div>
      <p className="soap-later">
        <b>A</b> 考えられること・<b>P</b> 次にすること … あとの『判断』で選びます
      </p>

      {memos.length === 0 ? (
        <p className="muted">まだメモがありません。「問診」と「診察」で、先に情報を集めましょう。</p>
      ) : (
        <details className="soap-alt">
          <summary>ドラッグしにくいときはこちら</summary>
          <table className="soap-table">
            <thead>
              <tr>
                <th>メモ</th>
                <th title="S：患者さんが話したこと">S</th>
                <th title="O：診察で分かったこと">O</th>
              </tr>
            </thead>
            <tbody>
              {memos.map((m) => (
                <tr key={m.id}>
                  <td>{m.text}</td>
                  <td>
                    <label className="chk">
                      <input
                        type="checkbox"
                        aria-label={`${m.text} を S に入れる`}
                        checked={soapS.includes(m.id)}
                        onChange={() => toggleSoap('S', m.id)}
                      />
                    </label>
                  </td>
                  <td>
                    <label className="chk">
                      <input
                        type="checkbox"
                        aria-label={`${m.text} を O に入れる`}
                        checked={soapO.includes(m.id)}
                        onChange={() => toggleSoap('O', m.id)}
                      />
                    </label>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      <ProceedButton />
    </div>
  )
}
