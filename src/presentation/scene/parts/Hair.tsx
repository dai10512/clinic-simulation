import { useMemo } from 'react'
import { Color, Quaternion, Vector3 } from 'three'

type HairKind = 'bun' | 'short' | 'thinning'

type Tuft = { pos: [number, number, number]; quat: [number, number, number, number]; len: number; rad: number; color: string }

// 決まった並びの疑似乱数（描画のたびに髪型が変わらないように）
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const UP = new Vector3(0, 1, 0)

// 頭（単位球）の表面に、頭皮に沿って後ろ下へ流れる短い房を並べる。毛先が顔・首に垂れないよう、終わりの位置も確かめる。
function makeTufts(kind: HairKind, base: string): Tuft[] {
  const rand = rng(kind === 'bun' ? 11 : kind === 'thinning' ? 23 : 7)
  const thin = kind === 'thinning'
  const bun = kind === 'bun'
  const count = thin ? 18 : bun ? 26 : 30
  const out: Tuft[] = []
  const baseColor = new Color(base)
  // 顔・首にかからないか（単位球の座標）
  const inFace = (v: Vector3) => (v.z > 0.2 && v.y < 0.58 && Math.abs(v.x) < 0.82) || (v.z > -0.1 && v.y < 0.05) || v.y < -0.42
  let guard = 0
  while (out.length < count && guard++ < 800) {
    const theta = rand() * Math.PI * 2 // 水平角（0 が正面 +z）
    const y = -0.3 + rand() * 1.25 // -0.3〜0.95
    const rr = Math.sqrt(Math.max(0, 1 - y * y))
    const p = new Vector3(Math.sin(theta) * rr, y, Math.cos(theta) * rr)
    if (inFace(p)) continue
    if (thin && p.y > 0.5 && Math.abs(p.x) < 0.75) continue // 頭頂は薄く
    // 流れ：頭頂から後ろ・下へ（前髪の側は額へ向かわないよう、後ろ向きを強める）
    const flow = new Vector3(p.x * 0.2, -0.6, -1)
    const d = flow.sub(p.clone().multiplyScalar(flow.dot(p))).normalize()
    const dir = d.clone().addScaledVector(p, 0.08 + rand() * 0.08).normalize()
    const len = thin ? 0.1 + rand() * 0.1 : bun ? 0.16 + rand() * 0.14 : 0.12 + rand() * 0.14
    const rad = thin ? 0.05 + rand() * 0.025 : 0.06 + rand() * 0.035
    const end = p.clone().addScaledVector(dir, len + rad)
    if (inFace(end)) continue
    const q = new Quaternion().setFromUnitVectors(UP, dir)
    // 少し埋めて、頭皮から生えているように見せる
    const pos = p.clone().multiplyScalar(0.985).addScaledVector(dir, len * 0.5)
    const c = baseColor.clone().multiplyScalar(0.8 + rand() * 0.35)
    out.push({ pos: [pos.x, pos.y, pos.z], quat: [q.x, q.y, q.z, q.w], len, rad, color: `#${c.getHexString()}` })
  }
  return out
}

export function Hair({ r, color, kind = 'short' }: { r: number; color: string; kind?: HairKind }) {
  const thin = kind === 'thinning'
  const bun = kind === 'bun'
  const tufts = useMemo(() => makeTufts(kind, color), [kind, color])
  const dark = useMemo(() => `#${new Color(color).multiplyScalar(0.82).getHexString()}`, [color])
  const mat = <meshStandardMaterial color={dark} roughness={0.95} />
  return (
    <group scale={[r, r * 1.035, r * 0.98]}>
      {/* 閉じた楕円体を後ろにずらし、頭との交線を生え際にする。薄毛は頭頂が透けるよう低く小さく。 */}
      <mesh position={[0, thin ? -0.02 : 0.085, -0.13]} scale={[1.035, thin ? 0.9 : 1.01, 1.015]} castShadow>
        <sphereGeometry args={[1, 24, 16]} />
        {mat}
      </mesh>
      <mesh position={[0, -0.15, -0.4]} scale={[0.91, bun ? 0.87 : 0.76, 0.78]} castShadow>
        <sphereGeometry args={[1, 24, 16]} />
        {mat}
      </mesh>
      {/* 分け目から左右に流す前髪（薄毛は細く短く） */}
      <group rotation={[-(thin ? 1.0 : 0.7), 0.23, -0.22, 'YXZ']}>
        <mesh position={[0, 0, 0.89]} scale={[0.59, thin ? 0.12 : 0.235, thin ? 0.12 : 0.21]} castShadow>
          <sphereGeometry args={[1, 20, 14]} />
          {mat}
        </mesh>
      </group>
      <group rotation={[-(thin ? 0.95 : 0.68), -0.71, 0.42, 'YXZ']}>
        <mesh position={[0, 0, 0.93]} scale={[0.345, thin ? 0.1 : 0.21, thin ? 0.09 : 0.157]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
          {mat}
        </mesh>
      </group>
      {/* もみあげ */}
      {[-1, 1].map((side) => (
        <group key={side} rotation={[-0.36, side * 1.27, side * 0.18, 'YXZ']}>
          <mesh position={[0, 0, 0.945]} scale={[0.225, thin ? 0.36 : 0.39, thin ? 0.1 : 0.135]} castShadow>
            <sphereGeometry args={[1, 16, 12]} />
            {mat}
          </mesh>
        </group>
      ))}
      {/* 房：毛先の凹凸と明暗 */}
      {tufts.map((t, i) => (
        <mesh key={i} position={t.pos} quaternion={t.quat}>
          <capsuleGeometry args={[t.rad, t.len, 3, 8]} />
          <meshStandardMaterial color={t.color} roughness={0.95} />
        </mesh>
      ))}
      {bun && (
        <>
          {/* 後頭部のふくらみ：横から見てヘルメットに見えないよう、つむじの後ろに丸みを足す */}
          <mesh position={[0, 0.14, -0.5]} scale={[0.88, 0.76, 0.72]} castShadow>
            <sphereGeometry args={[1, 24, 14]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.62, -0.86]} castShadow>
            <sphereGeometry args={[0.42, 20, 14]} />
            {mat}
          </mesh>
          {/* 顔の横に下ろした髪（耳の前から顎の上まで） */}
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.93, -0.12, 0.08]} rotation={[0.12, 0, side * 0.1]} scale={[0.17, 0.62, 0.42]} castShadow>
              <sphereGeometry args={[1, 16, 12]} />
              {mat}
            </mesh>
          ))}
          {/* お団子のまとめ筋 */}
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[0, 0.62, -0.86]} rotation={[0.3 + i * 0.5, i * 0.7, i * 0.9]} scale={[1, 0.55, 1]}>
              <torusGeometry args={[0.4, 0.035, 6, 20]} />
              <meshStandardMaterial color={i % 2 ? color : dark} roughness={0.95} />
            </mesh>
          ))}
          <mesh position={[0, 0.5, -0.78]} rotation={[-0.75, 0, 0]}>
            <torusGeometry args={[0.39, 0.05, 8, 24]} />
            <meshStandardMaterial color="#8fc1d8" roughness={0.6} />
          </mesh>
        </>
      )}
    </group>
  )
}
