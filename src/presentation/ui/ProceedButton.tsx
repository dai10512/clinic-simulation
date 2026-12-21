import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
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
  const initialFlash = useRef(flash)
  useEffect(() => {
    if (!flash || flash === initialFlash.current) return
    setShown(flash)
    const t = setTimeout(() => setShown(null), 900)
    return () => clearTimeout(t)
  }, [flash])
  return shown === flash ? shown : null
}

/** 残りがあるときだけ、ボタンの直下で確認する。 */
export function ProceedButton({ className = '' }: { className?: string }) {
  const goDecision = useGame((s) => s.goDecision)
  const { unsorted } = useUnsortedCount()
  const [confirming, setConfirming] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const open = confirming && unsorted > 0

  const close = useCallback(() => {
    setConfirming(false)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    cancel.current?.focus()
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    // 先に確認を閉じ、同じ Esc でカルテ全体まで閉じない。
    document.addEventListener('keydown', onEscape, true)
    return () => document.removeEventListener('keydown', onEscape, true)
  }, [open, close])

  useEffect(() => {
    if (confirming && unsorted === 0) setConfirming(false)
  }, [confirming, unsorted])

  return (
    <div>
      <button
        ref={trigger}
        type="button"
        className={`primary proceed-btn ${className}`}
        aria-expanded={unsorted > 0 ? open : undefined}
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (unsorted === 0) goDecision()
          else if (open) close()
          else setConfirming(true)
        }}
      >
        判断へ進む →
      </button>
      {open && (
        <section id={panelId} className="proceed-confirm" aria-label="判断へ進む前の確認">
          <p id={`${panelId}-message`}>あと{unsorted}個、振り分けていません。このまま進みますか？</p>
          <div className="proceed-confirm-actions">
            <button ref={cancel} type="button" aria-describedby={`${panelId}-message`} onClick={close}>
              戻って振り分ける
            </button>
            <button type="button" className="primary" onClick={goDecision}>
              このまま進む
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
