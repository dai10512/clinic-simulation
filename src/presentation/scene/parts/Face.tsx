/**
 * 手作りの人形のやさしい顔。頭（半径 r の球）の中心に置く。正面は +z。
 * 小さな黒い目・うすい眉・ほんのりほお・小さな口。こわく見えないよう、目は小さく、口は軽い笑みにする。
 */
export function Face({ r, brow = '#4a3a30', calm = false, skin = '#e6bc98' }: { r: number; brow?: string; calm?: boolean; skin?: string }) {
  const eyeX = r * 0.38
  const eyeY = r * 0.06
  const surf = (x: number, y: number) => Math.sqrt(Math.max(r * r - x * x - y * y, 0))
  return (
    <group>
      {/* 鼻（小さなふくらみ） */}
      <mesh position={[0, -r * 0.12, surf(0, -r * 0.12) + r * 0.02]} scale={[0.9, 1, 0.8]} castShadow>
        <sphereGeometry args={[r * 0.12, 12, 10]} />
        <meshStandardMaterial color={skin} roughness={0.8} />
      </mesh>
      {/* 耳（横の小さなふくらみ。向きの目印にもなる） */}
      {[-1, 1].map((sd) => (
        <mesh key={`ear${sd}`} position={[sd * r * 0.97, -r * 0.02, -r * 0.05]} scale={[0.45, 1, 0.8]} castShadow>
          <sphereGeometry args={[r * 0.2, 12, 10]} />
          <meshStandardMaterial color={skin} roughness={0.8} />
        </mesh>
      ))}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          {/* 目 */}
          <mesh position={[sd * eyeX, eyeY, surf(eyeX, eyeY) - 0.002]} scale={[1, 1.25, 0.5]}>
            <sphereGeometry args={[r * 0.095, 12, 10]} />
            <meshStandardMaterial color="#2a2220" roughness={0.5} />
          </mesh>
          {/* 眉 */}
          <mesh
            position={[sd * eyeX, eyeY + r * 0.27, surf(eyeX, eyeY + r * 0.27) - 0.001]}
            rotation={[0, 0, sd * (calm ? 0.05 : -0.08)]}
            scale={[1, 0.28, 0.4]}
          >
            <sphereGeometry args={[r * 0.2, 10, 8]} />
            <meshStandardMaterial color={brow} roughness={0.9} />
          </mesh>
          {/* ほお */}
          <mesh position={[sd * r * 0.6, -r * 0.2, surf(r * 0.6, -r * 0.2) - 0.004]} scale={[1, 0.7, 0.3]}>
            <sphereGeometry args={[r * 0.17, 10, 8]} />
            <meshStandardMaterial color="#e89a8c" roughness={1} transparent opacity={0.45} />
          </mesh>
        </group>
      ))}
      {/* 口（下に向けた弧＝やわらかい笑み） */}
      <mesh position={[0, -r * 0.34, surf(0, -r * 0.34) - 0.001]} rotation={[0, 0, Math.PI]} scale={[1, 0.7, 0.5]}>
        <torusGeometry args={[r * 0.17, r * 0.03, 6, 14, Math.PI]} />
        <meshStandardMaterial color="#9a5a4f" roughness={0.8} />
      </mesh>
    </group>
  )
}
