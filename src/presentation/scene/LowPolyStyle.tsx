import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Mesh, MeshStandardMaterial } from 'three'

/**
 * ローポリ調の見た目：面を角ばらせて（flatShading）、ポリゴンらしさを出す。
 * 部品ごとに書き足さずに済むよう、シーンの中のマテリアルを1秒おきに見て、まだのものだけ切り替える。
 * 画面（モニター）の文字や画像のように、平らで質感の要らないものは対象外（meshBasicMaterial は触らない）。
 */
export function LowPolyStyle() {
  const scene = useThree((s) => s.scene)
  const since = useRef(1)
  useFrame((_, dt) => {
    since.current += dt
    if (since.current < 1) return
    since.current = 0
    scene.traverse((o) => {
      if (!(o instanceof Mesh)) return
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of mats) {
        if (m instanceof MeshStandardMaterial && !m.flatShading) {
          m.flatShading = true
          m.needsUpdate = true
        }
      }
    })
  })
  return null
}
