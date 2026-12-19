import { useState } from 'react'
import { useGame } from '../application/gameStore'
import { ClinicScene, type ViewMode } from './scene/ClinicScene'
import { DecisionScreen, ReceptionCard, ResultScreen, TitleScreen } from './ui/screens'
import { RoomHud } from './ui/RoomHud'
import { Sidebar, useSidebarCollapsed } from './ui/Sidebar'
import { VisualStyleToggle } from './ui/VisualStyleToggle'

function App() {
  const phase = useGame((s) => s.phase)
  const [view, setView] = useState<ViewMode>('doctor')
  const collapsed = useSidebarCollapsed((s) => s.collapsed)

  return (
    <div className={`app${phase === 'title' || collapsed ? ' sb-off' : ''}`}>
      {/* 3D の診察室は常に後ろに出しておく */}
      <ClinicScene view={view} />
      {phase === 'title' && <TitleScreen />}
      {phase === 'reception' && <ReceptionCard />}
      {phase === 'room' && <RoomHud />}
      {phase === 'decision' && <DecisionScreen />}
      {phase === 'result' && <ResultScreen />}
      <VisualStyleToggle />
      <Sidebar view={view} onToggleView={() => setView(view === 'doctor' ? 'overview' : 'doctor')} />
    </div>
  )
}

export default App
