import { useState } from 'react'
import { useGame } from '../application/gameStore'
import { ClinicScene, type ViewMode } from './scene/ClinicScene'
import { DecisionScreen, ReceptionCard, ResultScreen, TitleScreen } from './ui/screens'
import { RoomHud } from './ui/RoomHud'
import { ControlsHelp } from './ui/ControlsHelp'

export const DISCLAIMER = '学習用の簡略化で、医療行為の判断には使わないでください'

function App() {
  const phase = useGame((s) => s.phase)
  const [view, setView] = useState<ViewMode>('doctor')

  return (
    <div className="app">
      {/* 3D の診察室は常に後ろに出しておく */}
      <ClinicScene view={view} />
      <h1 className="title">
        脳神経内科クリニック（架空）
        <button
          type="button"
          className="view-toggle"
          onClick={() => setView(view === 'doctor' ? 'overview' : 'doctor')}
        >
          {view === 'doctor' ? '全体を見る' : '医師の目線に戻る'}
        </button>
      </h1>
      {phase === 'title' && <TitleScreen />}
      {phase === 'reception' && <ReceptionCard />}
      {phase === 'room' && <RoomHud />}
      {phase === 'decision' && <DecisionScreen />}
      {phase === 'result' && <ResultScreen />}
      <ControlsHelp view={view} />
      <p className="disclaimer">{DISCLAIMER}</p>
    </div>
  )
}

export default App
