import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../application/gameStore'

/** 振り分けていないメモの数（問診・診察のメモのうち、S にも O にも入れていないもの） */
export function useUnsortedCount() {
  const asked = useGame((s) => s.askedHistory.length)
  const done = useGame((s) => s.doneExams.length)
  const soapS = useGame((s) => s.soapS)
  const soapO = useGame((s) => s.soapO)
  const sorted = new Set([...soapS, ...soapO]).size
  return { total: asked + done, sorted, unsorted: Math.max(0, asked + done - sorted) }
}

/** 直近に振り分けたメモを、短いあいだだけ返す（ドロップ直後の反応用。正誤は出さない） */
export function useJustPlaced() {
  const flash = useGame((s) => s.flash)
  const [shown, setShown] = useState<typeof flash>(null)
  // 開いた時点で残っていた反応は流さない（PC を開き直すたびに光らないように）
  const initialN = useRef(flash?.n)
  useEffect(() => {
    if (!flash || flash.n === initialN.current) return
    setShown(flash)
    const t = setTimeout(() => setShown(null), 900)
    return () => clearTimeout(t)
  }, [flash])
  return shown
}

/**
 * 「判断へ進む」の大きなボタン。振り分けていないメモが残っていたら、
 * window.confirm ではなく、画面の中で確認を出す。
 */
export function ProceedButton({ className = '' }: { className?: string }) {
  const goDecision = useGame((s) => s.goDecision)
  const { unsorted } = useUnsortedCount()
  const [confirming, setConfirming] = useState(false)
  // 振り分け終わったら確認は不要
  useEffect(() => {
    if (unsorted === 0) setConfirming(false)
  }, [unsorted])

  if (confirming) {
    return (
      <div className={`proceed-confirm ${className}`} role="alertdialog" aria-label="判断へ進む前の確認">
        <p>あと{unsorted}個、振り分けていません。このまま進みますか？</p>
        <div className="proceed-confirm-actions">
          <button type="button" autoFocus onClick={() => setConfirming(false)}>
            戻って振り分ける
          </button>
          <button type="button" className="primary" onClick={goDecision}>
            このまま進む
          </button>
        </div>
      </div>
    )
  }
  return (
    <button
      type="button"
      className={`primary proceed-btn ${className}`}
      onClick={() => (unsorted > 0 ? setConfirming(true) : goDecision())}
    >
      判断へ進む →
    </button>
  )
}
