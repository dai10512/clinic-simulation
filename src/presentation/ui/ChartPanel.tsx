import { useState, type DragEvent } from 'react'
import { CHART_CARD_TYPE } from './chartDrag'
import { useGame } from '../../application/gameStore'
import { ProceedButton, useJustPlaced, useUnsortedCount } from './ProceedButton'

/**
 * 6. カルテ（SOAP）。メモを S（患者さんが話したこと）と O（診察で分かったこと）に振り分けてまとめる。
 * 入れ方は、左の見返しのカードの「S に入れる」「O に入れる」ボタン（ドラッグでもよい）。欄の ✕ で外す。
 * A・P は次の「判断」で選ぶ。
 */
export function ChartPanel({ showHeading = true }: { showHeading?: boolean } = {}) {
  const c = useGame((s) => s.caseData)
  const asked = useGame((s) => s.askedHistory)
  const done = useGame((s) => s.doneExams)
  const soapS = useGame((s) => s.soapS)
  const soapO = useGame((s) => s.soapO)
  const placeSoap = useGame((s) => s.placeSoap)
  const undoPlacement = useGame((s) => s.undoPlacement)
  const lastPlacement = useGame((s) => s.lastPlacement)
  const { total, sorted, unsorted } = useUnsortedCount()
  const just = useJustPlaced()
  const [over, setOver] = useState<'S' | 'O' | null>(null)
  const dropProps = (section: 'S' | 'O') => ({
    onDragOver: (e: DragEvent<HTMLElement>) => {
      if (!e.dataTransfer.types.includes(CHART_CARD_TYPE)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      setOver(section)
    },
    onDragLeave: (e: DragEvent<HTMLElement>) => {
      if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return
      setOver((current) => current === section ? null : current)
    },
    onDrop: (e: DragEvent<HTMLElement>) => {
      setOver(null)
      const id = e.dataTransfer.getData(CHART_CARD_TYPE)
      if (!id) return
      e.preventDefault()
      placeSoap(section, id)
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
        <p className="empty">カードをドロップできます</p>
      ) : (
        <ul>
          {ids.map((id) => (
            <li key={id} className={just?.id === id ? 'just-placed' : undefined}>
              <span>{textOf(id)}</span>
              <button type="button" className="soap-remove" aria-label={`${textOf(id)} を ${section} から外す`} title="外す" onClick={() => placeSoap(null, id)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )

  return (
    <div className="chart">
      {showHeading && <h3>カルテ（SOAP）</h3>}
      <div className="chart-toolbar">
        <div className="chart-progress" role="status" aria-label="振り分けの進み具合">
          <div className="chart-progress-text">
            <b>{sorted}/{total}</b> 振り分け済み・残り {unsorted} 件
            {total > 0 && unsorted === 0 && <span className="all-done"> ✅ 全部できました</span>}
          </div>
          <div className="chart-progress-bar" aria-hidden="true">
            <div style={{ width: `${pct}%` }} />
          </div>
        </div>
        <button type="button" className="chart-undo" aria-label="直前の操作を取り消す" disabled={!lastPlacement} onClick={undoPlacement}>
          取り消す
        </button>
      </div>
      <div className="soap-boxes" aria-label="カルテの欄">
        {box('S', '患者さん', '患者さんが話したこと', soapS)}
        {box('O', '診察', '診察で分かったこと', soapO)}
      </div>
      <p className="soap-later">
        A・P は次の「判断」で選びます。
      </p>

      {memos.length === 0 && (
        <p className="muted">まだメモがありません。「問診」と「診察」で、先に情報を集めましょう。</p>
      )}

      <ProceedButton />
    </div>
  )
}
