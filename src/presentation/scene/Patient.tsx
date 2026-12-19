import { useRef } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import type { Group } from 'three'

/**
 * 箱とカプセルで組んだ仮の患者の人形（立った姿勢）。
 * 関節ごとに group を分け、歩き方とふるえを付ける。後で glTF（.glb）のモデルに差し替える。
 */
export type Gait = 'none' | 'normal' | 'shuffling'

type Props = ThreeElements['group'] & {
  gait?: Gait
  tremor?: boolean
}

const SKIN = '#e8c4a0'
const SHIRT = '#7d9cc0'
const PANTS = '#4a4a5a'

/** 歩き方ごとの動きの大きさ（見た目のための仮の値） */
const GAIT_PARAMS = {
  normal: { cadence: 5, stride: 0.45, armLeft: 0.35, armRight: 0.35, speed: 0.6, lean: 0 },
  shuffling: { cadence: 8, stride: 0.12, armLeft: 0.12, armRight: 0.03, speed: 0.25, lean: 0.18 },
} as const

/** 往復する距離（ローカルの前方向） */
const WALK_RANGE = 1.4

export function Patient({ gait = 'none', tremor = false, ...props }: Props) {
  const body = useRef<Group>(null)
  const upper = useRef<Group>(null)
  const lShoulder = useRef<Group>(null)
  const rShoulder = useRef<Group>(null)
  const rHand = useRef<Group>(null)
  const lHip = useRef<Group>(null)
  const rHip = useRef<Group>(null)
  const walkDist = useRef(0)

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const p = gait === 'none' ? null : GAIT_PARAMS[gait]

    if (p) {
      const swing = Math.sin(t * p.cadence)
      lHip.current!.rotation.x = swing * p.stride
      rHip.current!.rotation.x = -swing * p.stride
      // 腕は反対側の脚と同じ向きに振る
      lShoulder.current!.rotation.x = -swing * p.armLeft
      rShoulder.current!.rotation.x = swing * p.armRight
      upper.current!.rotation.x = p.lean

      // 前へ進み、端で向きを変えて戻る
      walkDist.current = (walkDist.current + delta * p.speed) % (WALK_RANGE * 2)
      const d = walkDist.current
      const forward = d < WALK_RANGE
      body.current!.position.z = forward ? d : WALK_RANGE * 2 - d
      body.current!.rotation.y = forward ? 0 : Math.PI
    } else {
      for (const g of [lHip, rHip, lShoulder, rShoulder]) g.current!.rotation.x = 0
      upper.current!.rotation.x = 0
      body.current!.position.z = 0
      body.current!.rotation.y = 0
      walkDist.current = 0
    }

    // 右手のふるえ（見た目のための仮の速さと幅）
    rHand.current!.rotation.z = tremor ? Math.sin(t * 2 * Math.PI * 5) * 0.12 : 0
  })

  return (
    <group {...props}>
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
            <Arm x={-0.27} shoulderRef={lShoulder} />
            <Arm x={0.27} shoulderRef={rShoulder} handRef={rHand} />
          </group>
        </group>
        {/* 腰 */}
        <mesh position={[0, 0.88, 0]} castShadow>
          <boxGeometry args={[0.38, 0.12, 0.2]} />
          <meshStandardMaterial color={PANTS} />
        </mesh>
        <Leg x={-0.1} hipRef={lHip} />
        <Leg x={0.1} hipRef={rHip} />
      </group>
    </group>
  )
}

function Arm({
  x,
  shoulderRef,
  handRef,
}: {
  x: number
  shoulderRef: React.RefObject<Group | null>
  handRef?: React.RefObject<Group | null>
}) {
  return (
    <group ref={shoulderRef} position={[x, 1.42, 0]}>
      <mesh position={[0, -0.25, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.38, 6, 12]} />
        <meshStandardMaterial color={SHIRT} />
      </mesh>
      {/* 手首を支点に手を動かせるようにする */}
      <group ref={handRef} position={[0, -0.48, 0]}>
        <mesh position={[0, -0.05, 0]} castShadow>
          <sphereGeometry args={[0.055, 16, 12]} />
          <meshStandardMaterial color={SKIN} />
        </mesh>
      </group>
    </group>
  )
}

function Leg({ x, hipRef }: { x: number; hipRef: React.RefObject<Group | null> }) {
  return (
    <group ref={hipRef} position={[x, 0.85, 0]}>
      <mesh position={[0, -0.4, 0]} castShadow>
        <capsuleGeometry args={[0.07, 0.66, 6, 12]} />
        <meshStandardMaterial color={PANTS} />
      </mesh>
      {/* 足 */}
      <mesh position={[0, -0.81, 0.05]} castShadow>
        <boxGeometry args={[0.1, 0.06, 0.24]} />
        <meshStandardMaterial color="#3a2a1a" />
      </mesh>
    </group>
  )
}
