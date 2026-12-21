import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useGame } from '../application/gameStore'
import type { ViewMode } from './scene/ClinicScene'
import { usePc } from './scene/doctorState'
import { DecisionScreen, ReceptionCard, ResultScreen, TitleScreen } from './ui/screens'
import { RoomHud } from './ui/RoomHud'
import { Sidebar } from './ui/Sidebar'
import { useSidebarCollapsed } from './ui/sidebarState'
import { SceneBoundary } from './SceneBoundary'
import { VisualStyleToggle } from './ui/VisualStyleToggle'

const ClinicScene = lazy(() =>
  import('./scene/ClinicScene').then((module) => ({ default: module.ClinicScene })),
)

function App() {
  const phase = useGame((s) => s.phase)
  const chartOpen = usePc((s) => s.open) && phase === 'room'
  const documentView = chartOpen || phase === 'decision' || phase === 'result'
  const appRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<ViewMode>('doctor')
  const [sceneFailed, setSceneFailed] = useState(false)
  const [sceneStarted, setSceneStarted] = useState(false)
  const collapsed = useSidebarCollapsed(phase)

  // 非表示タブで開かれたときは、表示されるまで重い 3D の取得を始めない。
  useEffect(() => {
    if (sceneStarted) return
    let frame: number | undefined
    const startWhenVisible = () => {
      if (document.hidden || frame !== undefined) return
      frame = requestAnimationFrame(() => {
        frame = undefined
        if (!document.hidden) setSceneStarted(true)
      })
    }
    startWhenVisible()
    document.addEventListener('visibilitychange', startWhenVisible)
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', startWhenVisible)
    }
  }, [sceneStarted])

  useEffect(() => {
    const target = appRef.current?.querySelector<HTMLElement>(
      phase === 'room' ? '.step[aria-current="step"] .step-head, .sidebar.collapsed button' : '.overlay :is(h1, h2)',
    )
    if (!target) return
    if (phase !== 'room') target.tabIndex = -1
    target.focus({ preventScroll: true })
  }, [phase])

  return (
    <div
      ref={appRef}
      data-phase={phase}
      data-chart={chartOpen ? 'open' : undefined}
      className={`app${phase === 'title' || collapsed ? ' sb-off' : ''}${sceneFailed ? ' scene-unavailable' : ''}`}
      onKeyDown={(event) => {
        if (phase !== 'room' || event.code !== 'Space') return
        // ボタン上のスペースは選択に使い、3D の立ち上がり操作には渡さない。
        if (event.target instanceof Element && event.target.closest('button, input, select, textarea, [role="button"]')) {
          event.stopPropagation()
        }
      }}
    >
      <div className="scene-layer" role="region" aria-label="3D診察室" inert={documentView}>
        <SceneBoundary onFailure={() => setSceneFailed(true)}>
          <Suspense fallback={<p className="scene-loading" role="status">診察室を読み込み中…</p>}>
            {sceneStarted && <ClinicScene view={view} />}
          </Suspense>
        </SceneBoundary>
      </div>
      {phase === 'title' && <TitleScreen />}
      {phase === 'reception' && <ReceptionCard />}
      {phase === 'room' && <RoomHud sceneUnavailable={sceneFailed} />}
      {phase === 'decision' && <DecisionScreen />}
      {phase === 'result' && <ResultScreen />}
      {phase === 'title' && !sceneFailed && <VisualStyleToggle />}
      <Sidebar sceneUnavailable={sceneFailed} view={view} onToggleView={() => setView(view === 'doctor' ? 'overview' : 'doctor')} />
    </div>
  )
}

export default App
