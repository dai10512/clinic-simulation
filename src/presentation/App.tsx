import { useGame } from '../application/gameStore'
import { ClinicScene } from './scene/ClinicScene'
import { DecisionScreen, ReceptionCard, ResultScreen, TitleScreen } from './ui/screens'
import { RoomHud } from './ui/RoomHud'

export const DISCLAIMER = '学習用の簡略化で、医療行為の判断には使わないでください'

function App() {
  const phase = useGame((s) => s.phase)

  return (
    <div className="app">
      {/* 3D の診察室は常に後ろに出しておく */}
      <ClinicScene />
      <h1 className="title">
        脳神経内科クリニック（架空）診察室
        <span className="hint">ドラッグで視点を回転、ホイールで拡大・縮小</span>
      </h1>
      {phase === 'title' && <TitleScreen />}
      {phase === 'reception' && <ReceptionCard />}
      {phase === 'room' && <RoomHud />}
      {phase === 'decision' && <DecisionScreen />}
      {phase === 'result' && <ResultScreen />}
      <p className="disclaimer">{DISCLAIMER}</p>
    </div>
  )
}

export default App
