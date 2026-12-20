type HairKind = 'bun' | 'short' | 'thinning'

export function Hair({ r, color, kind = 'short' }: { r: number; color: string; kind?: HairKind }) {
  const mat = <meshStandardMaterial color={color} roughness={0.7} />
  const thin = kind === 'thinning'
  const bun = kind === 'bun'
  return (
    <group scale={[r, r * 1.035, r * 0.98]}>
      {/* 閉じた楕円体を後ろにずらし、頭との交線を生え際にする。 */}
      <mesh position={[0, 0.085, -0.13]} scale={[1.035, thin ? 0.975 : 1.01, 1.015]} castShadow>
        <sphereGeometry args={[1, 32, 24]} />
        {mat}
      </mesh>
      <mesh position={[0, -0.15, -0.4]} scale={[0.91, bun ? 0.87 : 0.76, 0.78]} castShadow>
        <sphereGeometry args={[1, 32, 24]} />
        {mat}
      </mesh>
      {/* 分け目から左右に流す。頭の中心を軸に回して額に沿わせる。 */}
      <group rotation={[-(thin ? 1.0 : 0.7), 0.23, -0.22, 'YXZ']}>
        <mesh position={[0, 0, 0.89]} scale={[0.59, thin ? 0.155 : 0.235, thin ? 0.148 : 0.21]} castShadow>
          <sphereGeometry args={[1, 32, 20]} />
          {mat}
        </mesh>
      </group>
      <group rotation={[-(thin ? 0.95 : 0.68), -0.71, 0.42, 'YXZ']}>
        <mesh position={[0, 0, 0.93]} scale={[0.345, thin ? 0.14 : 0.21, thin ? 0.108 : 0.157]} castShadow>
          <sphereGeometry args={[1, 24, 16]} />
          {mat}
        </mesh>
      </group>
      {[-1, 1].map((side) => (
        <group key={side} rotation={[-0.36, side * 1.27, side * 0.18, 'YXZ']}>
          <mesh position={[0, 0, 0.945]} scale={[0.225, thin ? 0.36 : 0.39, thin ? 0.1 : 0.135]} castShadow>
            <sphereGeometry args={[1, 24, 16]} />
            {mat}
          </mesh>
        </group>
      ))}
      {bun && (
        <>
          {/* 後頭部のふくらみ：横から見てヘルメットに見えないよう、つむじの後ろに丸みを足す */}
          <mesh position={[0, 0.14, -0.5]} scale={[0.88, 0.76, 0.72]} castShadow>
            <sphereGeometry args={[1, 32, 20]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.38, -1.14]} castShadow>
            <sphereGeometry args={[0.42, 24, 16]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.32, -1.02]} rotation={[Math.PI / 2.6, 0, 0]}>
            <torusGeometry args={[0.39, 0.05, 8, 24]} />
            <meshStandardMaterial color="#8fc1d8" roughness={0.6} />
          </mesh>
        </>
      )}
    </group>
  )
}
