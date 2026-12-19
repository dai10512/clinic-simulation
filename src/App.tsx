import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { ExamRoom } from './scene/ExamRoom'
import { Patient } from './scene/Patient'

export const DISCLAIMER = '学習用の簡略化で、医療行為の判断には使わないでください'

function App() {
  return (
    <div className="app">
      <Canvas shadows camera={{ position: [4, 3.2, 5], fov: 50 }}>
        <color attach="background" args={['#dfe6ea']} />
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[3, 6, 4]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <ExamRoom />
        {/* 患者は椅子の手前（医師側）に立ち、医師のほうを向く */}
        <Patient position={[0.3, 0, 0.6]} rotation={[0, -Math.PI / 2, 0]} />
        <OrbitControls target={[0, 0.9, 0]} maxPolarAngle={Math.PI / 2.05} minDistance={2} maxDistance={12} />
      </Canvas>
      <h1 className="title">
        脳神経内科クリニック（架空）診察室
        <span className="hint">ドラッグで視点を回転、ホイールで拡大・縮小</span>
      </h1>
      <p className="disclaimer">{DISCLAIMER}</p>
    </div>
  )
}

export default App
