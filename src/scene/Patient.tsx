import type { ThreeElements } from '@react-three/fiber'

/**
 * 箱とカプセルで組んだ仮の患者の人形（立った姿勢）。
 * 関節ごとに group を分けておき、次のステップで歩き方やふるえを付けられるようにする。
 * 後で glTF（.glb）のモデルに差し替える。
 */
type Props = ThreeElements['group']

const SKIN = '#e8c4a0'
const SHIRT = '#7d9cc0'
const PANTS = '#4a4a5a'

export function Patient(props: Props) {
  return (
    <group {...props}>
      {/* 胴体 */}
      <mesh name="torso" position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[0.42, 0.55, 0.22]} />
        <meshStandardMaterial color={SHIRT} />
      </mesh>
      {/* 腰 */}
      <mesh position={[0, 0.88, 0]} castShadow>
        <boxGeometry args={[0.38, 0.12, 0.2]} />
        <meshStandardMaterial color={PANTS} />
      </mesh>
      {/* 首と頭 */}
      <mesh position={[0, 1.52, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.1, 12]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>
      <mesh name="head" position={[0, 1.68, 0]} castShadow>
        <sphereGeometry args={[0.13, 24, 16]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>
      {/* 白髪（70代の仮の目印） */}
      <mesh position={[0, 1.73, -0.02]} castShadow>
        <sphereGeometry args={[0.135, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2.2]} />
        <meshStandardMaterial color="#d8d8d8" />
      </mesh>

      {/* 腕（肩を支点に回せるよう group を分ける） */}
      <Arm side="left" />
      <Arm side="right" />
      {/* 脚（股関節を支点） */}
      <Leg side="left" />
      <Leg side="right" />
    </group>
  )
}

function Arm({ side }: { side: 'left' | 'right' }) {
  const x = side === 'left' ? -0.27 : 0.27
  return (
    <group name={`${side}Shoulder`} position={[x, 1.42, 0]}>
      <mesh position={[0, -0.25, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.38, 6, 12]} />
        <meshStandardMaterial color={SHIRT} />
      </mesh>
      {/* 手 */}
      <mesh name={`${side}Hand`} position={[0, -0.53, 0]} castShadow>
        <sphereGeometry args={[0.055, 16, 12]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>
    </group>
  )
}

function Leg({ side }: { side: 'left' | 'right' }) {
  const x = side === 'left' ? -0.1 : 0.1
  return (
    <group name={`${side}Hip`} position={[x, 0.85, 0]}>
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
