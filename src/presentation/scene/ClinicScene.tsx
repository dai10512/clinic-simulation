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
import { Nurse } from './Nurse'
import { SeatSpot } from './SeatSpot'
import { useDoctor } from './doctorState'
import { Patient, type Gait, type Pose, type SeatedAction, type Spot } from './Patient'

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

/** 患者の椅子（医師と向かい合う）と、歩いてもらうときの出発点（医師の前を横切る線） */
const PATIENT_SEAT: Spot = { x: 0.9, z: 0.6, yaw: -Math.PI / 2 }
const WALK_START: Spot = { x: 1.6, z: -1.0, yaw: 0 }

/** 「全体を見る」：部屋の外の斜め上から、部屋の中心を軸に回して見る */
function OverviewView() {
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = 50
      camera.updateProjectionMatrix()
    }
    camera.position.set(4.5, 4.5, 5.5)
  }, [camera])
  return <OrbitControls target={[0, 0.9, 0]} maxPolarAngle={Math.PI / 2.05} minDistance={2} maxDistance={14} />
}

export function ClinicScene({ view }: { view: ViewMode }) {
  const animation = useGame((s) => s.animation)
  const staging = toStaging(animation)
  const seated = useDoctor((s) => s.seated)

  return (
    <Canvas shadows camera={{ position: [4, 3.2, 5], fov: 60 }}>
      <color attach="background" args={['#dfe6ea']} />
      <ambientLight intensity={0.7} />
      <hemisphereLight args={['#ffffff', '#c9b79c', 0.4]} />
      <directionalLight
        position={[1, 2.6, 0.5]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <ExamRoom />
      <Furnishings />
      {/* 看護師：ベッドのそばで控え、患者のほうを向く */}
      <Nurse position={[-1.75, 0, 0.75]} rotation={[0, Math.PI * 0.6, 0]} />
      <Patient seat={PATIENT_SEAT} walkStart={WALK_START} {...staging} />
      {/* 医師（自分）：立って歩くか、自分の椅子に座る */}
      <Doctor seated={seated} firstPerson={view === 'doctor'} />
      <SeatSpot />
      {view === 'doctor' ? <DoctorView /> : <OverviewView />}
    </Canvas>
  )
}
