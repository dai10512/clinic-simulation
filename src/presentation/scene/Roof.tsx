/**
 * 屋根：建物全体（診察室＋廊下、待合）を覆うフラット屋根（パラペットつき）。
 * 天井は ExamRoom・Hallway にある（下向きの片面板なので、上からは見えない）。
 *
 * - 医師の目線では、いつも屋根がある。
 * - 全体を見るでは、屋根を開けると上へ持ち上がって消える（約0.6秒）。
 *   開けていなくても、カーソルを当てると 25% の透け具合になり、中をのぞける。
 * 影は落とさない（castShadow を付けない）ので、室内は暗くならない。
 */
import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, MeshStandardMaterial, PlaneGeometry, type Group } from 'three'
import { WALL_H } from './ExamRoom'
import { useRoof } from './roofState'

const BOX = new BoxGeometry(1, 1, 1)
const PLANE = new PlaneGeometry(1, 1)
const BODY = new MeshStandardMaterial({ color: '#dcd7cb' })
const TOP = new MeshStandardMaterial({ color: '#8b8f96' })
const MATS = [BODY, TOP]

const SLAB_H = 0.25
const PARAPET_H = 0.3
const PARAPET_T = 0.16
const Y0 = WALL_H + SLAB_H / 2 // 板の中心

/** 板（中心 x・z、大きさ w×d） */
const SLABS = [
  { x: -6.1, z: 2.0, w: 6.2, d: 9.4 }, // 待合（x -9.2〜-3、z -2.7〜6.7）
  { x: 0.1, z: 1.0, w: 6.4, d: 7.4 }, // 診察室と廊下（x -3〜3.2、z -2.7〜4.7）
]
/** パラペットの線（外周の L 字） */
const OUTLINE: [number, number][] = [[-9.2, -2.7], [3.2, -2.7], [3.2, 4.7], [-3, 4.7], [-3, 6.7], [-9.2, 6.7], [-9.2, -2.7]]
const PARAPETS = OUTLINE.slice(1).map(([x1, z1], i) => {
  const [x0, z0] = OUTLINE[i]
  const horizontal = z0 === z1
  const len = Math.abs(horizontal ? x1 - x0 : z1 - z0) + PARAPET_T
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: horizontal ? len : PARAPET_T, d: horizontal ? PARAPET_T : len }
})

const LIFT = 12

export function Roof({ overview }: { overview: boolean }) {
  const open = useRoof((s) => s.open)
  const autoOpen = useRoof((s) => s.autoOpen)
  const group = useRef<Group>(null)
  const state = useRef({ lift: 0, fade: 0 })
  const [hover, setHover] = useState(false)

  // 最初に全体を見るへ切り替えたとき、屋根を自動で開ける
  useEffect(() => {
    if (overview) autoOpen()
    else setHover(false)
  }, [overview, autoOpen])

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    const st = state.current
    const k = 1 - Math.exp(-6 * delta)
    st.lift += ((overview && open ? 1 : 0) - st.lift) * k
    st.fade += ((overview && hover && !open ? 1 : 0) - st.fade) * k
    g.visible = st.lift < 0.985
    g.position.y = st.lift * LIFT
    const transparent = st.fade > 0.01
    const opacity = 1 - 0.75 * st.fade
    for (const m of MATS) {
      if (m.transparent !== transparent) {
        m.transparent = transparent
        m.depthWrite = !transparent
        m.needsUpdate = true
      }
      m.opacity = opacity
    }
  })

  const events = overview
    ? {
        onPointerOver: () => setHover(true),
        onPointerOut: () => setHover(false),
      }
    : {}

  return (
    <group ref={group}>
      {SLABS.map((s, i) => (
        <group key={i} {...events}>
          <mesh geometry={BOX} material={BODY} position={[s.x, Y0, s.z]} scale={[s.w, SLAB_H, s.d]} />
          <mesh
            geometry={PLANE}
            material={TOP}
            position={[s.x, WALL_H + SLAB_H + 0.002, s.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[s.w - 0.2, s.d - 0.2, 1]}
          />
        </group>
      ))}
      {PARAPETS.map((p, i) => (
        <mesh key={i} geometry={BOX} material={BODY} position={[p.x, WALL_H + SLAB_H + PARAPET_H / 2, p.z]} scale={[p.w, PARAPET_H, p.d]} {...events} />
      ))}
    </group>
  )
}
