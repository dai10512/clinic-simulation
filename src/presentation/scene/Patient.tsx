import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'

/**
 * 箱とカプセルで組んだ仮の患者の人形。ローカルの +z が正面。
 * 関節（肩・肘・手首・股・膝）ごとに group を分けて動かす。後で glTF（.glb）のモデルに差し替える。
 */
export type Gait = 'none' | 'normal' | 'shuffling'
export type Pose = 'stand' | 'sit'
/** 座った姿勢で見せる診察の動き */
export type SeatedAction = 'none' | 'armFlex' | 'kneeReflex'
/** 床の上の場所と向き（ローカルの +z を向ける回転） */
export type Spot = { x: number; z: number; yaw: number }

type Props = {
  /** 座る椅子。始めはここに座っている */
  seat: Spot
  /** 歩いてもらうときの出発点。ここから前へ往復する */
  walkStart: Spot
  pose?: Pose
  gait?: Gait
  tremor?: boolean
  action?: SeatedAction
}

const SKIN = '#e8c4a0'
const SHIRT = '#7d9cc0'
const PANTS = '#4a4a5a'

/** 歩き方ごとの動きの大きさ（見た目のための仮の値） */
const GAIT_PARAMS = {
  normal: { cadence: 5, stride: 0.45, armLeft: 0.35, armRight: 0.35, speed: 0.6, lean: 0 },
  shuffling: { cadence: 8, stride: 0.12, armLeft: 0.12, armRight: 0.03, speed: 0.25, lean: 0.18 },
} as const
/** 椅子と出発点のあいだを移るときの歩き（診察の所見ではない、ふつうの移動） */
const TRANSIT = { cadence: 5, stride: 0.25, armLeft: 0.2, armRight: 0.2, speed: 0.45, lean: 0.05 }

/** 往復する距離（ローカルの前方向） */
const WALK_RANGE = 1.4
/** 座ったときに腰を下げる量と、後ろへずらす量 */
const SIT_DROP = 0.36
const SIT_BACK = -0.12
/** 立つ・座るにかかる速さ（1秒あたり） */
const SIT_SPEED = 1.4
/** 向きを変える速さ（rad/秒） */
const TURN_SPEED = 3

const HALF_PI = Math.PI / 2

/** a を b へ、最大 step だけ近い回りで回す */
function turnToward(a: number, b: number, step: number) {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return Math.abs(diff) <= step ? b : a + Math.sign(diff) * step
}

/**
 * 患者は椅子に座っているのが基本。歩いてもらうときは、立ち上がって出発点まで歩き、
 * 往復したあと、また椅子まで歩いて座る（場所が一瞬で切り替わらないように）。
 */
export function Patient({ seat, walkStart, pose = 'sit', gait = 'none', tremor = false, action = 'none' }: Props) {
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const upper = useRef<Group>(null)
  const lShoulder = useRef<Group>(null)
  const rShoulder = useRef<Group>(null)
  const lElbow = useRef<Group>(null)
  const rElbow = useRef<Group>(null)
  const rHand = useRef<Group>(null)
  const lHip = useRef<Group>(null)
  const rHip = useRef<Group>(null)
  const lKnee = useRef<Group>(null)
  const rKnee = useRef<Group>(null)
  /** いまの場所・向き・座り具合（0 = 立つ、1 = 座る）と、往復の進み */
  const st = useRef({ x: seat.x, z: seat.z, yaw: seat.yaw, sit: 1, gaitOn: false, gaitDist: 0 })

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const m = st.current
    const wantSeat = pose === 'sit' || gait === 'none'
    const goal = wantSeat ? seat : walkStart
    let stride: typeof TRANSIT | null = null

    if (wantSeat) m.gaitOn = false
    if (m.gaitOn) {
      // 出発点から前へ進み、端で向きを変えて戻る
      const p = GAIT_PARAMS[gait as 'normal' | 'shuffling']
      stride = p
      m.gaitDist = (m.gaitDist + delta * p.speed) % (WALK_RANGE * 2)
      const d = m.gaitDist
      const forward = d < WALK_RANGE
      const along = forward ? d : WALK_RANGE * 2 - d
      m.x = walkStart.x + Math.sin(walkStart.yaw) * along
      m.z = walkStart.z + Math.cos(walkStart.yaw) * along
      m.yaw = turnToward(m.yaw, forward ? walkStart.yaw : walkStart.yaw + Math.PI, TURN_SPEED * 2 * delta)
    } else {
      const dx = goal.x - m.x
      const dz = goal.z - m.z
      const dist = Math.hypot(dx, dz)
      if (dist > 0.03) {
        if (m.sit > 0) {
          // まず立ち上がる
          m.sit = Math.max(0, m.sit - delta * SIT_SPEED)
        } else {
          // 行き先のほうを向いて歩く
          m.yaw = turnToward(m.yaw, Math.atan2(dx, dz), TURN_SPEED * delta)
          const step = Math.min(dist, TRANSIT.speed * delta)
          m.x += (dx / dist) * step
          m.z += (dz / dist) * step
          stride = TRANSIT
        }
      } else {
        m.x = goal.x
        m.z = goal.z
        m.yaw = turnToward(m.yaw, goal.yaw, TURN_SPEED * delta)
        const facing = Math.abs(Math.atan2(Math.sin(goal.yaw - m.yaw), Math.cos(goal.yaw - m.yaw))) < 0.01
        if (facing && wantSeat) m.sit = Math.min(1, m.sit + delta * SIT_SPEED)
        if (facing && !wantSeat) {
          m.gaitOn = true
          m.gaitDist = 0
        }
      }
    }

    // いったん立った姿勢に戻してから、座り具合と動きを重ねる
    for (const g of [lHip, rHip, lKnee, rKnee, lShoulder, rShoulder, lElbow, rElbow]) g.current!.rotation.x = 0
    root.current!.position.set(m.x, 0, m.z)
    root.current!.rotation.y = m.yaw
    const s = m.sit
    body.current!.position.set(0, -SIT_DROP * s, SIT_BACK * s)
    lHip.current!.rotation.x = -HALF_PI * s
    rHip.current!.rotation.x = -HALF_PI * s
    lKnee.current!.rotation.x = HALF_PI * s
    rKnee.current!.rotation.x = HALF_PI * s
    lElbow.current!.rotation.x = -1.2 * s
    rElbow.current!.rotation.x = -1.2 * s
    upper.current!.rotation.x = stride ? stride.lean : 0

    if (stride) {
      const swing = Math.sin(t * stride.cadence)
      lHip.current!.rotation.x = swing * stride.stride
      rHip.current!.rotation.x = -swing * stride.stride
      // 腕は反対側の脚と同じ向きに振る
      lShoulder.current!.rotation.x = -swing * stride.armLeft
      rShoulder.current!.rotation.x = swing * stride.armRight
    }

    if (s >= 1) {
      if (action === 'armFlex') {
        // 右の肘をゆっくり曲げ伸ばしする（見た目のための仮の速さと幅）
        rShoulder.current!.rotation.x = -0.3
        rElbow.current!.rotation.x = -0.3 - (1 - Math.cos(t * 1.6)) * 0.8
      }
      if (action === 'kneeReflex') {
        // 左右の膝を交互に軽く跳ねさせる（左右で同じ大きさ）
        const cycle = 1.6
        const phase = t % cycle
        const kick = phase < 0.35 ? Math.sin((phase / 0.35) * Math.PI) * 0.4 : 0
        const knee = Math.floor(t / cycle) % 2 === 0 ? rKnee : lKnee
        knee.current!.rotation.x = HALF_PI - kick
      }
    }

    // 右手のふるえ（見た目のための仮の速さと幅）
    rHand.current!.rotation.z = tremor ? Math.sin(t * 2 * Math.PI * 5) * 0.12 : 0
  })

  return (
    <group ref={root}>
      <group ref={body}>
        {/* 上半身（前かがみの角度を付けるため腰を支点にする） */}
        <group ref={upper} position={[0, 0.88, 0]}>
          <group position={[0, -0.88, 0]}>
            {/* 胴体 */}
            <mesh position={[0, 1.2, 0]} castShadow>
              <boxGeometry args={[0.42, 0.55, 0.22]} />
              <meshStandardMaterial color={SHIRT} />
            </mesh>
            {/* 首と頭 */}
            <mesh position={[0, 1.52, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.05, 0.1, 12]} />
              <meshStandardMaterial color={SKIN} />
            </mesh>
            <mesh position={[0, 1.68, 0]} castShadow>
              <sphereGeometry args={[0.13, 24, 16]} />
              <meshStandardMaterial color={SKIN} />
            </mesh>
            {/* 白髪（70代の仮の目印） */}
            <mesh position={[0, 1.73, -0.02]} castShadow>
              <sphereGeometry args={[0.135, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2.2]} />
              <meshStandardMaterial color="#d8d8d8" />
            </mesh>
            <Arm x={-0.27} shoulderRef={lShoulder} elbowRef={lElbow} />
            <Arm x={0.27} shoulderRef={rShoulder} elbowRef={rElbow} handRef={rHand} />
          </group>
        </group>
        {/* 腰 */}
        <mesh position={[0, 0.88, 0]} castShadow>
          <boxGeometry args={[0.38, 0.12, 0.2]} />
          <meshStandardMaterial color={PANTS} />
        </mesh>
        <Leg x={-0.1} hipRef={lHip} kneeRef={lKnee} />
        <Leg x={0.1} hipRef={rHip} kneeRef={rKnee} />
      </group>
    </group>
  )
}

type Ref = React.RefObject<Group | null>

function Arm({ x, shoulderRef, elbowRef, handRef }: { x: number; shoulderRef: Ref; elbowRef: Ref; handRef?: Ref }) {
  return (
    <group ref={shoulderRef} position={[x, 1.42, 0]}>
      {/* 上腕 */}
      <mesh position={[0, -0.14, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.18, 6, 12]} />
        <meshStandardMaterial color={SHIRT} />
      </mesh>
      <group ref={elbowRef} position={[0, -0.28, 0]}>
        {/* 前腕 */}
        <mesh position={[0, -0.11, 0]} castShadow>
          <capsuleGeometry args={[0.05, 0.16, 6, 12]} />
          <meshStandardMaterial color={SHIRT} />
        </mesh>
        {/* 手首を支点に手を動かせるようにする */}
        <group ref={handRef} position={[0, -0.24, 0]}>
          <mesh position={[0, -0.04, 0]} castShadow>
            <sphereGeometry args={[0.055, 16, 12]} />
            <meshStandardMaterial color={SKIN} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

function Leg({ x, hipRef, kneeRef }: { x: number; hipRef: Ref; kneeRef: Ref }) {
  return (
    <group ref={hipRef} position={[x, 0.85, 0]}>
      {/* もも */}
      <mesh position={[0, -0.21, 0]} castShadow>
        <capsuleGeometry args={[0.075, 0.28, 6, 12]} />
        <meshStandardMaterial color={PANTS} />
      </mesh>
      <group ref={kneeRef} position={[0, -0.42, 0]}>
        {/* すね */}
        <mesh position={[0, -0.19, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.26, 6, 12]} />
          <meshStandardMaterial color={PANTS} />
        </mesh>
        {/* 足 */}
        <mesh position={[0, -0.4, 0.05]} castShadow>
          <boxGeometry args={[0.1, 0.06, 0.24]} />
          <meshStandardMaterial color="#3a2a1a" />
        </mesh>
      </group>
    </group>
  )
}
