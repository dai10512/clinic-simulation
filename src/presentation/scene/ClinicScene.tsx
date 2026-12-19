import { useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { PerspectiveCamera } from 'three'
import { useGame } from '../../application/gameStore'
import type { Animation } from '../../domain/case'
import { Doctor } from './Doctor'
import { DoctorView } from './DoctorView'
import { ExamRoom } from './ExamRoom'
import { Furnishings } from './Furnishings'
import { Hallway } from './Hallway'
import { Outdoors } from './Outdoors'
import { Roof } from './Roof'
import { Nurse } from './Nurse'
import { SeatSpot } from './SeatSpot'
import { useDoctor } from './doctorState'
import type { Gait, Pose, SeatedAction } from './Patient'
import { WaitingPatients } from './WaitingPatients'

export type ViewMode = 'doctor' | 'overview'

type Staging = { pose: Pose; gait: Gait; tremor: boolean; action: SeatedAction }

/** 症例データの動きの名前を、人形の姿勢と動きに読み替える。基本は椅子に座ったまま */
function toStaging(animation: Animation): Staging {
  const base: Staging = { pose: 'sit', gait: 'none', tremor: false, action: 'none' }
  switch (animation) {
    case 'gait_normal':
      return { ...base, pose: 'stand', gait: 'normal' }
    case 'gait_shuffling':
      return { ...base, pose: 'stand', gait: 'shuffling' }
    case 'rest_tremor':
      return { ...base, tremor: true }
    case 'arm_flex':
      return { ...base, action: 'armFlex' }
    case 'reflex_normal':
      return { ...base, action: 'kneeReflex' }
    default:
      return base
  }
}

/** 「全体を見る」：高い斜め上から、机と患者の席のあたりを軸に見下ろす（低いと手前の壁が室内をふさぐ。軸を西に寄せて、サイドバーの右に室内が出るようにする） */
function OverviewView() {
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = 50
      camera.updateProjectionMatrix()
    }
    camera.position.set(2.5, 8, 4)
  }, [camera])
  return <OrbitControls target={[-1, 0.9, 0]} maxPolarAngle={Math.PI / 2.05} minDistance={2} maxDistance={22} />
}

/** 開発時だけ：計測用に R3F の状態を window に出す */
function DevProbe() {
  const state = useThree()
  useEffect(() => {
    ;(window as unknown as { __r3f: typeof state }).__r3f = state
  })
  return null
}

export function ClinicScene({ view }: { view: ViewMode }) {
  const animation = useGame((s) => s.animation)
  const staging = toStaging(animation)
  const seated = useDoctor((s) => s.seated)

  return (
    <Canvas shadows dpr={[1, 2]} gl={{ powerPreference: 'high-performance' }} camera={{ position: [4, 3.2, 5], fov: 60 }}>
      <color attach="background" args={['#bcd8ec']} />
      <ambientLight intensity={0.7} />
      <hemisphereLight args={['#ffffff', '#c9b79c', 0.4]} />
      <directionalLight
        position={[1, 2.6, 0.5]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      {import.meta.env.DEV && <DevProbe />}
      <ExamRoom />
      <Furnishings />
      <Hallway />
      <Outdoors />
      <Roof overview={view === 'overview'} />
      {/* 看護師：患者の椅子の斜め後ろに控え、医師（北西）のほうを向く */}
      {/* 看護師は医師の左後ろ（北東）に控え、患者のほうを向く。医師の視界とドアからの通り道をふさがない */}
      <Nurse position={[-0.6, 0, -1.0]} rotation={[0, -0.68, 0]} />
      {/* 患者：症例ごとに1人。待合で待ち、呼ばれたら診察室へ歩き、診察のあと会計して帰る */}
      <WaitingPatients staging={staging} />
      {/* 医師（自分）：立って歩くか、自分の椅子に座る */}
      <Doctor seated={seated} firstPerson={view === 'doctor'} />
      <SeatSpot />
      {view === 'doctor' ? <DoctorView /> : <OverviewView />}
    </Canvas>
  )
}
