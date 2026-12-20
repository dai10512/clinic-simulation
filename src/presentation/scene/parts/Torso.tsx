import { softBox } from './softBox'
import { useMemo } from 'react'
import { SplineCurve, Vector2 } from 'three'

/**
 * やわらかい胴体：腰がやや細く、胸〜肩にかけて広がり、肩の線は丸い。箱は使わない。
 * 原点が中心。高さ h（-h/2 〜 +0.56h：首のつけねへ僧帽筋のなだらかな坂）、幅 w（肩の最大幅）、奥行き d。上は首の太さにすぼまる。
 */
export function Torso({
  h,
  w,
  d,
  color,
  position,
  roughness = 0.85,
  waist = 0.86,
}: {
  h: number
  w: number
  d: number
  color: string
  position?: [number, number, number]
  roughness?: number
  /** 腰の細さ（肩の幅に対する割合） */
  waist?: number
}) {
  const points = useMemo(() => {
    const r = 0.5 // 単位円筒の半径を 0.5 にして、x を w、z を d で伸ばす
    const k = [
      new Vector2(0.001, -h / 2),
      new Vector2(r * waist * 0.97, -h / 2),
      new Vector2(r * waist, -h * 0.26),
      new Vector2(r * Math.max(0.94, waist), h * 0.1),
      // 胸 → 肩先：腕のつけねの高さで最大幅。そこから首へなで肩の坂
      new Vector2(r * 0.985, h * 0.3),
      new Vector2(r * 0.95, h * 0.405),
      new Vector2(r * 0.8, h * 0.468),
      new Vector2(r * 0.56, h * 0.505),
      new Vector2(r * 0.34, h * 0.522),
      new Vector2(0.044 / Math.max(w, 0.1), h * 0.54),
    ]
    return new SplineCurve(k).getPoints(24)
  }, [h, waist, w])
  return (
    <group position={position}>
      <mesh scale={[w, 1, d]} castShadow>
        <latheGeometry args={[points, 32]} />
        <meshStandardMaterial color={color} roughness={roughness} />
      </mesh>
      <mesh position={[0, h * 0.512, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.86, 1]}>
        <torusGeometry args={[0.067, 0.011, 10, 32]} />
        <meshStandardMaterial color={color} roughness={roughness} />
      </mesh>
      <group position={[-w * 0.21, h * 0.12, d * 0.425]} rotation={[0, -0.29, 0]}>
        <mesh geometry={softBox([0.086, 0.094, 0.013])} castShadow>
          <meshStandardMaterial color={color} roughness={roughness} />
        </mesh>
        <mesh position={[0, 0.042, 0.006]} geometry={softBox([0.088, 0.012, 0.009])}>
          <meshStandardMaterial color={color} roughness={roughness} />
        </mesh>
      </group>
    </group>
  )
}
