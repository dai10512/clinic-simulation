import { useMemo } from 'react'
import { Vector2 } from 'three'
import { softBox } from './softBox'

type Position = [number, number, number]

// 両端の半球を関節の中心まで延ばし、曲げた時にも隙間を作らない。
export function Limb({ length, top, bottom, color }: {
  length: number; top: number; bottom: number; color: string
}) {
  const profile = useMemo(() => {
    const arc = (radius: number, y: number, start: number) =>
      Array.from({ length: 7 }, (_, i) => {
        const a = start + i * Math.PI / 12
        return new Vector2(radius * Math.cos(a), y + radius * Math.sin(a))
      })
    return [...arc(bottom, -length, -Math.PI / 2), ...arc(top, 0, 0)]
  }, [length, top, bottom])
  return (
    <mesh castShadow>
      <latheGeometry args={[profile, 20]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  )
}

export function Shoe({ position, size, color }: { position: Position; size: Position; color: string }) {
  const [w, h, d] = size
  return (
    <group position={position}>
      <mesh position={[0, -h * 0.38, 0]} geometry={softBox([w, h * 0.24, d])} castShadow>
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      <mesh position={[0, -h * 0.05, 0]} geometry={softBox([w * 0.98, h * 0.64, d * 0.98])} castShadow>
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0, h * 0.1, -d * 0.15]} scale={[w * 0.48, h * 0.4, d * 0.32]}>
        <sphereGeometry args={[1, 20, 12]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
    </group>
  )
}
