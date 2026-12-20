import { useMemo } from 'react'
import { Vector2 } from 'three'

type Position = [number, number, number]

// 両端の半球を関節の中心まで延ばし、曲げた時にも隙間を作らない。
// bulge を渡すと、途中がふくらむ（もも・ふくらはぎ）。at はふくらみの位置（0 = 上端、1 = 下端）。
export function Limb({ length, top, bottom, color, bulge = 0, at = 0.35 }: {
  length: number; top: number; bottom: number; color: string; bulge?: number; at?: number
}) {
  const profile = useMemo(() => {
    const arc = (radius: number, y: number, start: number) =>
      Array.from({ length: 7 }, (_, i) => {
        const a = start + i * Math.PI / 12
        return new Vector2(radius * Math.cos(a), y + radius * Math.sin(a))
      })
    const mid = bulge
      ? Array.from({ length: 9 }, (_, i) => {
          const k = (i + 1) / 10 // 下端から上端へ
          const u = 1 - k // 上端からの位置
          const bump = u < at ? Math.sin((u / at) * Math.PI / 2) : Math.cos(((u - at) / (1 - at)) * Math.PI / 2)
          return new Vector2(bottom + (top - bottom) * k + bulge * bump * bump, -length * u)
        })
      : []
    return [...arc(bottom, -length, -Math.PI / 2), ...mid, ...arc(top, 0, 0)]
  }, [length, top, bottom, bulge, at])
  return (
    <mesh castShadow>
      <latheGeometry args={[profile, 24]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  )
}

/** くつ：だ円の靴底に、つま先の丸い甲と、足首まわりのふくらみ。size は [幅, 高さ, 長さ]、原点が中心 */
export function Shoe({ position, size, color }: { position: Position; size: Position; color: string }) {
  const [w, h, d] = size
  return (
    <group position={position}>
      {/* 靴底 */}
      <mesh position={[0, -h * 0.39, 0]} scale={[w, h * 0.22, d]} castShadow>
        <cylinderGeometry args={[0.5, 0.48, 1, 28]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {/* 甲：つま先へ低く丸くすぼまる */}
      <mesh position={[0, -h * 0.29, 0]} scale={[w * 0.485, h * 0.5, d * 0.485]} castShadow>
        <sphereGeometry args={[1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {/* かかと〜足首 */}
      <mesh position={[0, -h * 0.06, -d * 0.16]} scale={[w * 0.46, h * 0.44, d * 0.3]} castShadow>
        <sphereGeometry args={[1, 24, 14]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
    </group>
  )
}
