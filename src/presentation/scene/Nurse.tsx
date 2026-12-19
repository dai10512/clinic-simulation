import { Suspense, useRef } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import { Shape, Vector2, type Group } from 'three'
import { RoundedBox } from '@react-three/drei'
import { Hair } from './parts/Hair'
import { Face } from './parts/Face'
import { Human } from './models/Human'
import { useVisualStyle } from './visualStyle'

const UNIFORM = '#f2f6fa'
const TRIM = '#8fc1d8'
const SKIN = '#e6bc98'
/** 首元の V（先を下にした三角形。ローカル座標で y=0 が先、y=0.09 が首元） */
const V_SHAPE = new Shape([new Vector2(0, 0), new Vector2(0.07, 0.09), new Vector2(-0.07, 0.09)])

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
      {/* 脚とくつ */}
      {[-0.09, 0.09].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.42, 0]} castShadow>
            <capsuleGeometry args={[0.065, 0.66, 6, 12]} />
            <meshStandardMaterial color={UNIFORM} />
          </mesh>
          <mesh position={[x, 0.04, 0.04]} castShadow>
            <boxGeometry args={[0.1, 0.07, 0.22]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
      <group ref={upper}>
        {/* 胴（白衣のチュニック） */}
        <RoundedBox args={[0.38, 0.62, 0.22]} radius={0.04} smoothness={4} position={[0, 1.1, 0]} castShadow>
          <meshStandardMaterial color={UNIFORM} roughness={0.85} />
        </RoundedBox>
        {/* V ネック：胴の前の面（平らな部分）にぴったり重ねた肌色の V と、ふちどり。z ファイト防止に polygonOffset */}
        <mesh position={[0, 1.28, 0.1105]}>
          <shapeGeometry args={[V_SHAPE]} />
          <meshStandardMaterial color={SKIN} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
        </mesh>
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * 0.0325, 1.325, 0.1108]} rotation={[0, 0, sd * 0.7]}>
            <planeGeometry args={[0.014, 0.1]} />
            <meshStandardMaterial color={TRIM} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
          </mesh>
        ))}
        <mesh position={[0.1, 1.24, 0.1115]}>
          <boxGeometry args={[0.08, 0.04, 0.005]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        {/* 腕：前で手を重ねる */}
        {[-0.24, 0.24].map((x) => (
          <group key={x} position={[x, 1.36, 0]} rotation={[-0.35, 0, x > 0 ? 0.15 : -0.15]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.05, 0.3, 6, 12]} />
              <meshStandardMaterial color={UNIFORM} />
            </mesh>
            <mesh position={[x > 0 ? -0.05 : 0.05, -0.42, 0.04]} castShadow>
              <sphereGeometry args={[0.05, 12, 10]} />
              <meshStandardMaterial color={SKIN} />
            </mesh>
          </group>
        ))}
        {/* 頭・髪（後ろでまとめる） */}
        <mesh position={[0, 1.45, 0]}>
          <cylinderGeometry args={[0.05, 0.055, 0.14, 16]} />
          <meshStandardMaterial color={SKIN} />
        </mesh>
        <mesh position={[0, 1.62, 0]} castShadow>
          <sphereGeometry args={[0.115, 24, 16]} />
          <meshStandardMaterial color={SKIN} />
        </mesh>
        <group position={[0, 1.62, 0]}>
          <Face r={0.115} />
        </group>
        <group position={[0, 1.62, 0]}>
          <Hair r={0.115} color="#3a2a22" kind="bun" />
        </group>
      </group>
    </group>
  )
}
