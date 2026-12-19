import { Suspense, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { doctorBody } from './doctorState'
import { Face } from './parts/Face'
import { Human, type HumanHandle } from './models/Human'
import { ASSET_SIT } from './models/seatOffsets'
import { useVisualStyle } from './visualStyle'

const COAT = '#f7f7f7'
const PANTS = '#3b4a5a'
const SKIN = '#e0b48f'

/**
 * 医師（プレイヤー）の人形。白衣を着て、ローカルの +z が正面。位置と向きは doctorBody に従う。
 * - 一人称で座っているとき：頭を隠した座った体（下を向くと自分の膝と手が見える）
 * - 一人称で立っているとき：手は出さず、下を見たときだけ自分の足元（白衣のすそ・ズボン・くつ）が見える
 * - 全体を見るとき：頭まで出す
 */
export function Doctor({ seated, firstPerson }: { seated: boolean; firstPerson: boolean }) {
  const root = useRef<Group>(null)
  useFrame(() => {
    // 一人称で立っているときは手だけを出すので、体の group はない
    if (!root.current) return
    root.current.position.set(doctorBody.x, 0, doctorBody.z)
    root.current.rotation.y = doctorBody.facing
  })
  // 素材の体は「全体を見る」のときだけ。一人称は、膝と手が見える手作りの体のまま
  const asset = useVisualStyle((v) => v.style) === 'assets' && !firstPerson
  const primitive = seated ? <SeatedBody showHead={!firstPerson} /> : <StandingBody lowerOnly={firstPerson} />
  return (
    <group ref={root}>
      {asset ? (
        <Suspense fallback={primitive}>
          <DoctorAsset seated={seated} />
        </Suspense>
      ) : (
        primitive
      )}
    </group>
  )
}

/** 素材の医師。座っているときは SitDown の最後の姿勢、立っているときは、動いていれば歩き、止まれば立ち */
function DoctorAsset({ seated }: { seated: boolean }) {
  const human = useRef<HumanHandle>(null)
  const sitGroup = useRef<Group>(null)
  const last = useRef({ x: doctorBody.x, z: doctorBody.z, anim: '' })
  useFrame(() => {
    const h = human.current
    if (!h) return
    const l = last.current
    const moved = Math.hypot(doctorBody.x - l.x, doctorBody.z - l.z) > 0.002
    l.x = doctorBody.x
    l.z = doctorBody.z
    const a = seated ? 'sit' : moved ? 'walk' : 'idle'
    h.play(a, { speed: a === 'sit' ? 1.35 : a === 'walk' ? 1.2 : 1, instant: a === 'sit' && l.anim === '' })
    l.anim = a
    sitGroup.current?.position.set(0, seated ? -ASSET_SIT.drop : 0, seated ? ASSET_SIT.back : 0)
  })
  return (
    <group ref={sitGroup}>
      <Human ref={human} role="doctor" height={1.7} anim="idle" colors={{ shirt: '#f7f7f7' }} />
    </group>
  )
}

/** 立った姿。lowerOnly のとき（一人称）は、胴・腕・頭を出さず、足元だけ */
function StandingBody({ lowerOnly = false }: { lowerOnly?: boolean }) {
  return (
    <group>
      {!lowerOnly && (
        <>
          <mesh position={[0, 1.22, 0]} castShadow>
            <boxGeometry args={[0.4, 0.56, 0.22]} />
            <meshStandardMaterial color={COAT} />
          </mesh>
        </>
      )}
      {/* 白衣のすそ（一人称では、目が箱の中に入ってしまうので出さない） */}
      {!lowerOnly && (
        <mesh position={[0, 0.82, 0]} castShadow>
          <boxGeometry args={[0.42, 0.26, 0.24]} />
          <meshStandardMaterial color={COAT} />
        </mesh>
      )}
      {/* くつ */}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.04, 0.04]} castShadow>
          <boxGeometry args={[0.12, 0.08, 0.26]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      ))}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.36, 0]} castShadow>
          <boxGeometry args={[0.13, 0.72, 0.13]} />
          <meshStandardMaterial color={PANTS} />
        </mesh>
      ))}
      {!lowerOnly && (
        <>
          {[-0.26, 0.26].map((x) => (
            <mesh key={x} position={[x, 1.2, 0]} castShadow>
              <boxGeometry args={[0.1, 0.56, 0.1]} />
              <meshStandardMaterial color={COAT} />
            </mesh>
          ))}
          <mesh position={[0, 1.62, 0]} castShadow>
            <sphereGeometry args={[0.11, 24, 16]} />
            <meshStandardMaterial color={SKIN} />
          </mesh>
          <group position={[0, 1.62, 0]}>
            <Face r={0.11} calm />
          </group>
          <mesh position={[0, 1.67, -0.02]} castShadow>
            <sphereGeometry args={[0.112, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#2a2a2a" />
          </mesh>
        </>
      )}
    </group>
  )
}

/** 椅子に座った姿 */
function SeatedBody({ showHead }: { showHead: boolean }) {
  const coat = COAT
  const pants = PANTS
  const skin = SKIN
  const seat = 0.5
  return (
    <group>
      {/* 胴（白衣） */}
      <mesh position={[0, seat + 0.27, -0.05]} castShadow>
        <boxGeometry args={[0.38, 0.54, 0.22]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      {/* 白衣のすそ（ももの上にかかる） */}
      <mesh position={[0, seat + 0.03, 0.08]} castShadow>
        <boxGeometry args={[0.4, 0.06, 0.3]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      {/* 聴診器（首にかける。一人称では目の真下に来て視界をふさぐので出さない） */}
      {showHead && (
        <mesh position={[0, seat + 0.5, 0.02]} rotation={[Math.PI / 2.4, 0, 0]}>
          <torusGeometry args={[0.09, 0.012, 8, 24]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      )}
      {/* もも・すね・くつ */}
      {[-0.1, 0.1].map((x) => (
        <group key={x}>
          <mesh position={[x, seat, 0.2]} castShadow>
            <boxGeometry args={[0.14, 0.14, 0.44]} />
            <meshStandardMaterial color={pants} />
          </mesh>
          <mesh position={[x, seat / 2, 0.42]} castShadow>
            <boxGeometry args={[0.12, seat, 0.12]} />
            <meshStandardMaterial color={pants} />
          </mesh>
          <mesh position={[x, 0.04, 0.47]} castShadow>
            <boxGeometry args={[0.12, 0.08, 0.24]} />
            <meshStandardMaterial color="#222" />
          </mesh>
        </group>
      ))}
      {/* 腕：前腕を もも の上に乗せ、手を膝のあたりに置く（一人称で下を見ると見える） */}
      {[-0.21, 0.21].map((x) => (
        <group key={x} position={[x, seat + 0.48, -0.05]} rotation={[-0.3, 0, x > 0 ? 0.06 : -0.06]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.18, 6, 12]} />
            <meshStandardMaterial color={coat} />
          </mesh>
          <group position={[0, -0.27, 0]} rotation={[-1.15, 0, x > 0 ? -0.5 : 0.5]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <capsuleGeometry args={[0.04, 0.17, 6, 12]} />
              <meshStandardMaterial color={coat} />
            </mesh>
            {/* 手（指をそろえて少し平たく） */}
            <mesh position={[0, -0.27, 0.01]} castShadow>
              <boxGeometry args={[0.075, 0.1, 0.035]} />
              <meshStandardMaterial color={skin} />
            </mesh>
          </group>
        </group>
      ))}
      {showHead && (
        <>
          <mesh position={[0, seat + 0.6, -0.04]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 0.1, 12]} />
            <meshStandardMaterial color={skin} />
          </mesh>
          <mesh position={[0, seat + 0.74, -0.04]} castShadow>
            <sphereGeometry args={[0.11, 24, 16]} />
            <meshStandardMaterial color={skin} />
          </mesh>
          <group position={[0, seat + 0.74, -0.04]}>
            <Face r={0.11} calm />
          </group>
          {/* 髪 */}
          <mesh position={[0, seat + 0.79, -0.06]} castShadow>
            <sphereGeometry args={[0.112, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#2a2a2a" />
          </mesh>
        </>
      )}
    </group>
  )
}
