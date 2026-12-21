import { useEffect, useRef } from 'react'
import { useGame } from '../../application/gameStore'
import { usePc } from '../scene/doctorState'
import { ChartPanel } from './ChartPanel'
import { useSidebarPreferences } from './sidebarState'

/** 診察中の読み上げと、パソコンを開いたときのカルテ画面。 */
export function RoomHud({ sceneUnavailable }: { sceneUnavailable: boolean }) {
  const feedback = useGame((s) => s.feedback)
  const pc = usePc((s) => s.open)
  const closeButton = useRef<HTMLButtonElement>(null)
  const wasPcOpen = useRef(pc)
  // 診察室の画面を出るとき（判断へ進むなど）は、パソコンを閉じておく
  useEffect(() => () => usePc.getState().setOpen(false), [])

  useEffect(() => {
    if (!sceneUnavailable || !pc) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') usePc.getState().setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [sceneUnavailable, pc])

  useEffect(() => {
    if (pc) {
      closeButton.current?.focus({ preventScroll: true })
    } else if (wasPcOpen.current) {
      document.querySelector<HTMLElement>('.sidebar [data-open-chart], .sidebar.collapsed button')?.focus({ preventScroll: true })
    }
    wasPcOpen.current = pc
  }, [pc])

  const focusReference = () => {
    useSidebarPreferences.getState().setCollapsed('room', false)
    requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>('.ref-card.next .ref-put')
        ?? document.getElementById('chart-reference')
      target?.focus()
    })
  }

  return (
    <>
      {sceneUnavailable && !pc && (
        <p className="scene-status" role="status">3Dを表示できません。メニューから診察を続けられます。</p>
      )}
      {pc && (
        <section className="chart-reader" aria-labelledby="chart-reader-title">
          <header className="chart-reader-header">
            <h2 id="chart-reader-title">カルテ（SOAP）</h2>
            <div className="chart-reader-actions">
              <button type="button" onClick={focusReference}>メモへ</button>
              <button ref={closeButton} type="button" className="chart-reader-close" aria-keyshortcuts="Escape" onClick={() => usePc.getState().setOpen(false)}>
                診察室に戻る
              </button>
            </div>
          </header>
          <div className="chart-reader-body">
            <ChartPanel showHeading={false} />
          </div>
        </section>
      )}
      <div className="visually-hidden" role="status" aria-atomic="true">
        {feedback && !pc && `${feedback.kind === 'finding' ? '診察所見' : '患者の返答'}。 ${feedback.text}`}
      </div>
    </>
  )
}

