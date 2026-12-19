import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useGame } from '../../application/gameStore'
import type { Animation } from '../../domain/case'
import { ExamRoom } from './ExamRoom'
import { Patient, type Gait } from './Patient'

/** 症例データの動きの名前を、人形の歩き方・ふるえに読み替える */
function toPose(animation: Animation): { gait: Gait; tremor: boolean } {
  switch (animation) {
    case 'gait_normal':
      return { gait: 'normal', tremor: false }
    case 'gait_shuffling':
      return { gait: 'shuffling', tremor: false }
    case 'rest_tremor':
      return { gait: 'none', tremor: true }
    default:
      return { gait: 'none', tremor: false }
  }
}

export function ClinicScene() {
  const animation = useGame((s) => s.animation)
  const { gait, tremor } = toPose(animation)

  return (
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
      <Patient position={[0.3, 0, 0.6]} rotation={[0, -Math.PI / 2, 0]} gait={gait} tremor={tremor} />
      <OrbitControls target={[0, 0.9, 0]} maxPolarAngle={Math.PI / 2.05} minDistance={2} maxDistance={12} />
    </Canvas>
  )
}
