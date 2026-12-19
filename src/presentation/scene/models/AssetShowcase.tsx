import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { Human, type HumanAnim, type HumanRole } from './Human'
import { Prop, type PropName } from './Prop'
import { Nurse } from '../Nurse'
import { Patient } from '../Patient'
import { useVisualStyle } from '../visualStyle'

/**
 * 素材の見本（開発用）。http://localhost:5199/?showcase=1 で開く。
 * 人物は「列 = 役、行 = アニメーション」、小物は奥に並べる。本番の画面からは使わない。
 */
const ANIMS: HumanAnim[] = ['idle', 'walk', 'sit', 'standUp']
const PEOPLE: { role: HumanRole; female?: boolean; label: string; colors?: { shirt?: string; pants?: string } }[] = [
  { role: 'doctor', label: '医師', colors: { shirt: '#f4f6f8' } },
  { role: 'patient', label: '患者（男性）' },
  { role: 'patient', female: true, label: '患者（女性）' },
  { role: 'nurse', label: '看護師', colors: { shirt: '#eaf2f6' } },
]
const PROPS: { name: PropName; size?: { w?: number; h?: number; d?: number } }[] = [
  { name: 'desk', size: { w: 1.4 } },
  { name: 'chair', size: { h: 0.9 } },
  { name: 'monitor', size: { w: 0.5 } },
  { name: 'keyboard', size: { w: 0.45 } },
  { name: 'bed', size: { d: 1.9 } },
  { name: 'bench', size: { w: 1.5 } },
  { name: 'sofa', size: { w: 1.8 } },
  { name: 'shelf', size: { h: 1.8 } },
  { name: 'sink', size: { w: 0.6 } },
  { name: 'toilet', size: { h: 0.75 } },
  { name: 'plant', size: { h: 1.0 } },
  { name: 'plantSmall', size: { h: 0.4 } },
  { name: 'tree', size: { h: 4 } },
  { name: 'car', size: { w: 1.8 } },
]

function Primitives() {
  // 手作りの患者・看護師（今の見た目）。患者は待合の席に座った状態で出る
  const spot = { x: 0, z: 0, yaw: 0 }
  return (
    <group>
      <group position={[-9, 0, 0]}>
        <Patient
          seat={spot}
          walkStart={spot}
          bench={spot}
          routeIn={[]}
          routeOut={[]}
          stage="waiting"
          look={{ skin: '#e8c4a0', shirt: '#7d9cc0', pants: '#4a4a5a', hair: '#d8d8d8', scale: 1 }}
        />
      </group>
      <group position={[-7.5, 0, 0]}>
        <Nurse />
      </group>
    </group>
  )
}

/** ?cam=x,y,z,tx,ty,tz でカメラの位置と注目点を指定できる（撮影用） */
function readCam() {
  const v = new URLSearchParams(location.search).get('cam')?.split(',').map(Number)
  return v && v.length === 6 && v.every(Number.isFinite) ? v : null
}

export function AssetShowcase() {
  const cam = readCam()
  const [compare, setCompare] = useState(false)
  const style = useVisualStyle((s) => s.style)
  const setStyle = useVisualStyle((s) => s.setStyle)
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#cfd8dc' }}>
      <div style={{ position: 'absolute', zIndex: 2, top: 8, left: 8, display: 'flex', gap: 8 }}>
        <button onClick={() => setCompare((v) => !v)}>
          {compare ? '手作りを隠す' : '手作りの患者・看護師を左に並べる'}
        </button>
        <button onClick={() => setStyle(style === 'assets' ? 'primitive' : 'assets')}>
          見た目：{style === 'assets' ? '素材' : '手作り'}（保存される設定）
        </button>
      </div>
      <Canvas shadows camera={{ position: cam ? [cam[0]!, cam[1]!, cam[2]!] : [3, 5, 9], fov: 45 }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 8, 5]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03} />
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[40, 30]} />
          <meshStandardMaterial color="#e8e4dc" />
        </mesh>
        <Suspense fallback={null}>
          {PEOPLE.map((p, col) =>
            ANIMS.map((a, row) => (
              <group key={`${col}-${a}`} position={[col * 1.6, 0, row * 1.8 - 2]}>
                <Human role={p.role} female={p.female} anim={a} colors={p.colors} />
                {row === 0 && (
                  <Html position={[0, 2, 0]} center style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {p.label}
                  </Html>
                )}
              </group>
            )),
          )}
          {compare && <Primitives />}
          {PROPS.map((p, i) => (
            <group key={p.name} position={[i * 1.5 - 5, 0, -5]}>
              <Prop name={p.name} size={p.size} />
              <Html position={[0, 0, 0.6]} center style={{ fontSize: 11 }}>
                {p.name}
              </Html>
            </group>
          ))}
          {/* 正面の向きの確認：+z に向けた机と椅子 */}
          <group position={[8, 0, 1]}>
            <Prop name="desk" size={{ w: 1.4 }} />
            <Prop name="monitor" size={{ w: 0.5 }} position={[0, 0.74, 0]} />
            <Prop name="chair" size={{ h: 0.9 }} position={[0, 0, 0.9]} rotation={[0, Math.PI, 0]} />
          </group>
        </Suspense>
        <OrbitControls target={cam ? [cam[3]!, cam[4]!, cam[5]!] : [3, 0.8, 0]} />
      </Canvas>
    </div>
  )
}
