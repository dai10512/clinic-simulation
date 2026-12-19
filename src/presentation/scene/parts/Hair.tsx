/**
 * 手作りの人形の髪。頭（半径 r の球）の中心に置く。正面は +z。
 * 頭を包むなめらかなキャップ ＋ うしろのボリューム ＋ 前髪（平たい丸み）で、箱を使わない。
 * kind: 'bun' = うしろの低い位置でまとめたお団子（看護師）、'short' = 短髪（患者・医師）
 */
export function Hair({ r, color, kind = 'short' }: { r: number; color: string; kind?: 'bun' | 'short' }) {
  const mat = <meshStandardMaterial color={color} roughness={0.7} />
  const bun = kind === 'bun'
  return (
    <group>
      {/* 頭をおおうキャップ（上半分より少し下まで。ひたいは前髪で隠す） */}
      <mesh position={[0, r * 0.01, -r * 0.05]} rotation={[-0.36, 0, 0]} castShadow>
        <sphereGeometry args={[r * 1.07, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.47]} />
        {mat}
      </mesh>
      {/* うしろのボリューム（首すじの少し上まで） */}
      <mesh position={[0, -r * 0.12, -r * 0.3]} scale={[1, 0.95, 0.85]} castShadow>
        <sphereGeometry args={[r * 0.95, 24, 16]} />
        {mat}
      </mesh>
      {/* 前髪：ひたいの上を自然にかくす、平たい丸み。少し横に流す */}
      {/* 頭の丸みにそわせる（前に出しすぎると帽子のつばに見える） */}
      <mesh position={[r * 0.06, r * 0.6, r * 0.7]} rotation={[0.7, 0, -0.14]} scale={[0.95, 0.3, 0.35]} castShadow>
        <sphereGeometry args={[r * 0.85, 24, 16]} />
        {mat}
      </mesh>
      <mesh position={[-r * 0.52, r * 0.58, r * 0.54]} rotation={[0.4, -0.5, 0.65]} scale={[0.51, 0.26, 0.31]} castShadow>
        <sphereGeometry args={[r, 20, 12]} />
        {mat}
      </mesh>
      {/* 耳まわりの横髪 */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * r * 0.88, r * 0.38, -r * 0.1]} scale={[0.34, 0.94, 1.04]} castShadow>
          <sphereGeometry args={[r * 0.5, 24, 16]} />
          {mat}
        </mesh>
      ))}
      {bun && (
        <>
          {/* 低い位置のお団子とゴム */}
          <mesh position={[0, -r * 0.28, -r * 1.02]} castShadow>
            <sphereGeometry args={[r * 0.42, 24, 16]} />
            {mat}
          </mesh>
          <mesh position={[0, -r * 0.12, -r * 0.92]} rotation={[Math.PI / 2.6, 0, 0]}>
            <torusGeometry args={[r * 0.3, r * 0.05, 6, 16]} />
            <meshStandardMaterial color="#8fc1d8" roughness={0.6} />
          </mesh>
        </>
      )}
    </group>
  )
}
