import { useState } from 'react'
import { useGame } from '../application/gameStore'
import { ClinicScene, type ViewMode } from './scene/ClinicScene'
import { DecisionScreen, ReceptionCard, ResultScreen, TitleScreen } from './ui/screens'
import { RoomHud } from './ui/RoomHud'
import { usePc } from './scene/doctorState'
import { Sidebar } from './ui/Sidebar'

function App() {
  const phase = useGame((s) => s.phase)
  const pc = usePc((s) => s.open)
  const [view, setView] = useState<ViewMode>('doctor')

  return (
    <div className="app">
      {/* 3D の診察室は常に後ろに出しておく */}
      <ClinicScene view={view} />
      {phase === 'title' && <TitleScreen />}
      {phase === 'reception' && <ReceptionCard />}
      {phase === 'room' && <RoomHud />}
      {phase === 'decision' && <DecisionScreen />}
      {phase === 'result' && <ResultScreen />}
      <Sidebar view={view} />
      {/* 視点の切り替え：パソコンを使っているあいだは、同じ右上に「閉じる」ボタンが出るので隠す */}
      {!pc && (
        <div className="view-group">
          <button type="button" className="view-toggle" onClick={() => setView(view === 'doctor' ? 'overview' : 'doctor')}>
            {view === 'doctor' ? '部屋の全体を見る' : '医師の目線に戻る'}
          </button>
        </div>
      )}
    </div>
  )
}

export default App
