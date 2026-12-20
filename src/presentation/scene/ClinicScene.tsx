import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { PerspectiveCamera, Vector3 } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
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
import type { FaceAction, Gait, Pose, SeatedAction } from './Patient'
import { WaitingPatients } from './WaitingPatients'

export type ViewMode = 'doctor' | 'overview'

type Staging = { pose: Pose; gait: Gait; tremor: boolean; action: SeatedAction; face: FaceAction }

/** 症例データの動きの名前を、人形の姿勢と動きに読み替える。基本は椅子に座ったまま */
function toStaging(animation: Animation): Staging {
  const base: Staging = { pose: 'sit', gait: 'none', tremor: false, action: 'none', face: { kind: 'none', palsy: 0 } }
  switch (animation) {
    case 'gait_normal':
      return { ...base, pose: 'stand', gait: 'normal' }
    case 'gait_shuffling':
      return { ...base, pose: 'stand', gait: 'shuffling' }
    case 'rest_tremor':
      return { ...base, tremor: true }
    case 'arm_flex':
      return { ...base, action: 'armFlex' }
    case 'arms_forward_tremor':
      return { ...base, action: 'armsForward', tremor: true }
    case 'reflex_normal':
      return { ...base, action: 'kneeReflex' }
    // 顔の部品では、患者の右は -x（見ている医師から見て左）。動かない側を palsy で渡す
    case 'face_forehead_palsy_right':
      return { ...base, face: { kind: 'forehead', palsy: -1 } }
    case 'face_eyes_palsy_right':
      return { ...base, face: { kind: 'eyesClose', palsy: -1 } }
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

  // 回す軸ごと、カメラを平行に動かす（前は部屋の中心を向いたままで、端のほうを見られなかった）
  const controls = useRef<OrbitControlsImpl>(null)
  const keys = useRef(new Set<string>())
  useEffect(() => {
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && e.target.closest('input, textarea, select') !== null
    const down = (e: KeyboardEvent) => {
      if (!typing(e) && PAN_KEYS.has(e.code)) {
        keys.current.add(e.code)
        e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => keys.current.delete(e.code)
    const clear = () => keys.current.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])
  const forward = useRef(new Vector3())
  const right = useRef(new Vector3())
  const move = useRef(new Vector3())
  useFrame((_, dt) => {
    const c = controls.current
    const k = keys.current
    if (!c || k.size === 0) return
    const f = forward.current.subVectors(c.target, camera.position).setY(0).normalize()
    const r = right.current.set(-f.z, 0, f.x)
    const m = move.current.set(0, 0, 0)
    if (k.has('KeyW') || k.has('ArrowUp')) m.add(f)
    if (k.has('KeyS') || k.has('ArrowDown')) m.sub(f)
    if (k.has('KeyD') || k.has('ArrowRight')) m.add(r)
    if (k.has('KeyA') || k.has('ArrowLeft')) m.sub(r)
    if (m.lengthSq() > 0) m.normalize()
    if (k.has('KeyR')) m.y += 1
    if (k.has('KeyF')) m.y -= 1
    m.multiplyScalar(PAN_SPEED * Math.min(dt, 0.1))
    // 敷地の外や地面の下へ行きすぎないようにする
    const t = c.target
    m.x = clampStep(t.x, m.x, -16, 12)
    m.z = clampStep(t.z, m.z, -8, 24)
    m.y = clampStep(t.y, m.y, 0, 6)
    t.add(m)
    camera.position.add(m)
    c.update()
  })

  return (
    <OrbitControls
      ref={controls}
      target={[-1, 0.9, 0]}
      maxPolarAngle={Math.PI / 2.05}
      minDistance={2}
      maxDistance={22}
    />
  )
}

const PAN_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyF', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
/** 平行移動の速さ（m/秒） */
const PAN_SPEED = 3

/** v から step だけ動かしたとき、min..max をはみ出す分を削った step を返す */
function clampStep(v: number, step: number, min: number, max: number) {
  return Math.min(Math.max(v + step, min), max) - v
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
    <Canvas flat shadows dpr={[1, 2]} gl={{ powerPreference: 'high-performance' }} camera={{ position: [4, 3.2, 5], fov: 60 }}>
      {/* ローポリ調：明るい空色の背景、空の光を強く、日なたの光は暖色にする */}
      <color attach="background" args={['#9ee4ff']} />
      <ambientLight intensity={0.95} />
      <hemisphereLight args={['#fffaff', '#d9eeff', 1.9]} />
      <directionalLight
        position={[1, 2.6, 0.5]}
        color="#fff1cd"
        intensity={1.25}
        castShadow
        shadow-intensity={0.38}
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
      <Nurse position={[0.3, 0, -1.6]} rotation={[0, -0.75, 0]} />
      {/* 患者：症例ごとに1人。待合で待ち、呼ばれたら診察室へ歩き、診察のあと会計して帰る */}
      <WaitingPatients staging={staging} />
      {/* 医師（自分）：立って歩くか、自分の椅子に座る */}
      <Doctor seated={seated} firstPerson={view === 'doctor'} />
      <SeatSpot />
      {view === 'doctor' ? <DoctorView /> : <OverviewView />}
    </Canvas>
  )
}
