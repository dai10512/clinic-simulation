export function Face({ r, brow = '#4a3a30', calm = false, skin = '#e6bc98', expression = 'gentle' }: { r: number; brow?: string; calm?: boolean; skin?: string; expression?: 'neutral' | 'gentle' }) {
  const neutral = expression === 'neutral'
  // 正面は +z。単位球の表面に沿わせてから頭全体を少し縦長にする。
  const surface = (x: number, y: number) => Math.sqrt(1 - x * x - y * y)
  const eyeX = 0.37
  const eyeY = 0.055
  const smile = neutral ? 0.24 : calm ? 0.32 : 0.46
  return (
    <group scale={[r, r * 1.035, r * 0.98]}>
      <mesh castShadow>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color={skin} roughness={0.8} />
      </mesh>
      {/* あご〜ほお：球のままにせず、下あごを少しだけ前と下に出す */}
      <mesh position={[0, -0.3, 0.06]} scale={[0.86, 0.78, 0.86]} castShadow>
        <sphereGeometry args={[1, 32, 20]} />
        <meshStandardMaterial color={skin} roughness={0.8} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side, eyeY, 0.035]} scale={[0.145, 0.195, 0.12]} castShadow>
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial color={skin} roughness={0.8} />
          </mesh>
          <group position={[side * eyeX, eyeY, surface(eyeX, eyeY)]} rotation={[0, side * 0.38, 0]}>
            <mesh scale={[0.106, neutral ? 0.13 : 0.14, 0.065]}>
              <sphereGeometry args={[1, 24, 16]} />
              <meshStandardMaterial color="#2a2220" roughness={0.5} />
            </mesh>
            <mesh position={[-0.028, 0.046, 0.058]}>
              <sphereGeometry args={[0.029, 16, 12]} />
              <meshBasicMaterial color="white" toneMapped={false} />
            </mesh>
          </group>
          <mesh
            position={[side * eyeX, 0.318, surface(eyeX, 0.318)]}
            rotation={[-0.33, side * 0.4, side * (neutral ? -0.04 : calm ? 0.05 : -0.08), 'YXZ']}
            scale={[0.175, neutral ? 0.052 : 0.044, 0.036]}
          >
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial color={brow} roughness={0.9} />
          </mesh>
          {!neutral && (
            <mesh position={[side * 0.58, -0.18, surface(0.58, -0.18)]} rotation={[0.18, side * 0.63, 0, 'YXZ']} scale={[0.15, 0.09, 0.024]}>
              <sphereGeometry args={[1, 24, 16]} />
              <meshStandardMaterial color="#e89a8c" roughness={1} transparent opacity={0.45} />
            </mesh>
          )}
        </group>
      ))}
      <mesh position={[0, -0.115, 0.995]} scale={[0.094, 0.084, 0.086]} castShadow>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={skin} roughness={0.8} />
      </mesh>
      <group position={[0, -0.33, surface(0, 0.33) - 0.004]} rotation={[0.35, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI]} scale={[1, smile, 1]}>
          <torusGeometry args={[0.15, 0.026, 12, 24, Math.PI]} />
          <meshStandardMaterial color="#9a5a4f" roughness={0.8} />
        </mesh>
      </group>
    </group>
  )
}
