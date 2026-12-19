import { Suspense, useRef } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import type { Group } from 'three'
import { Hair } from './parts/Hair'
import { JointedArm } from './parts/JointedArm'
import { Torso } from './parts/Torso'
import { Face } from './parts/Face'
import { Human } from './models/Human'
import { useVisualStyle } from './visualStyle'

const UNIFORM = '#91e4fc'
const SKIN = '#e6bc98'

/**
 * 看護師の人形（仮）。ローカルの +z が正面。立って控え、ゆっくり体を揺らす（息づかい）。
 * 台詞や役割はまだ持たせない（仕様書にないため）。
 */
export function Nurse(props: ThreeElements['group']) {
  const asset = useVisualStyle((v) => v.style) === 'assets'
  if (!asset) return <NurseBody {...props} />
  // 素材の看護師。読み込み中は手作りの人形を出す
  return (
    <Suspense fallback={<NurseBody {...props} />}>
      <group {...props}>
        <Human role="nurse" anim="idle" height={1.6} />
      </group>
    </Suspense>
  )
}

function NurseBody(props: ThreeElements['group']) {
  const upper = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    upper.current!.position.y = Math.sin(t * 1.4) * 0.006
    upper.current!.rotation.y = Math.sin(t * 0.3) * 0.12
  })
  return (
    <group {...props}>
      {/* 脚：股関節 → もも → ひざ → すね → 足首 → くつ */}
      {[-0.09, 0.09].map((x) => (
        <group key={x} position={[x, 0.84, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.075, 24, 16]} />
            <meshStandardMaterial color={UNIFORM} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.07, 0.26, 6, 16]} />
            <meshStandardMaterial color={UNIFORM} roughness={0.85} />
          </mesh>
          <group position={[0, -0.4, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.064, 24, 16]} />
              <meshStandardMaterial color={UNIFORM} roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.19, 0]} castShadow>
              <capsuleGeometry args={[0.055, 0.26, 6, 16]} />
              <meshStandardMaterial color={UNIFORM} roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.37, 0]}>
              <sphereGeometry args={[0.048, 16, 12]} />
              <meshStandardMaterial color={UNIFORM} roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.4, 0.04]} scale={[0.1, 0.07, 0.24]} castShadow>
              <sphereGeometry args={[0.5, 24, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.8} />
            </mesh>
          </group>
        </group>
      ))}
      <group ref={upper}>
        {/* 胴（白衣のチュニック） */}
        <Torso h={0.64} w={0.38} d={0.22} color={UNIFORM} position={[0, 1.1, 0]} />
        {/* えり元は飾りなし（丸首の無地。首は胴の上の面から生える） */}
        <mesh position={[0.1, 1.24, 0.1115]}>
          <boxGeometry args={[0.08, 0.04, 0.005]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        {/* 腕：両わきに自然に下ろす（半そでなので前腕は肌） */}
        {[-1, 1].map((sd) => (
          <JointedArm
            key={sd}
            side={sd as 1 | -1}
            sleeve={UNIFORM}
            skin={SKIN}
            longSleeve={false}
            r={0.048}
            upperLen={0.26}
            foreLen={0.23}
            position={[sd * 0.2, 1.36, 0]}
            rotation={[0, 0, sd * 0.07]}
            elbowRotation={[-0.3, 0, 0]}
          />
        ))}
        {/* 頭・髪（後ろでまとめる） */}
        <mesh position={[0, 1.45, 0]}>
          <cylinderGeometry args={[0.05, 0.055, 0.14, 20]} />
          <meshStandardMaterial color={SKIN} />
        </mesh>
        <mesh position={[0, 1.59, 0]} castShadow>
          <sphereGeometry args={[0.115, 24, 16]} />
          <meshStandardMaterial color={SKIN} />
        </mesh>
        <group position={[0, 1.59, 0]}>
          <Face r={0.115} />
        </group>
        <group position={[0, 1.59, 0]}>
          <Hair r={0.115} color="#3a2a22" kind="bun" />
        </group>
      </group>
    </group>
  )
}
