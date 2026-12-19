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
      new Vector2(r * waist * 0.96, -h / 2),
      new Vector2(r * waist, -h * 0.3),
      new Vector2(r * 0.95, h * 0.12),
      new Vector2(r, h * 0.36),
      new Vector2(r * 0.9, h * 0.45),
      new Vector2(r * 0.62, h * 0.5),
      new Vector2(r * 0.34, h * 0.52),
      new Vector2(0.044 / Math.max(w, 0.1), h * 0.54),
    ]
    return new SplineCurve(k).getPoints(24)
  }, [h, waist, w])
  return (
    <mesh position={position} scale={[w, 1, d]} castShadow>
      <latheGeometry args={[points, 32]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  )
}
