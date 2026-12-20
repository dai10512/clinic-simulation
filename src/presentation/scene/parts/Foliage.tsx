import { SphereGeometry } from 'three'

const leaf = new SphereGeometry(1, 20, 12)

export function Foliage({ radius, green }: { radius: number; green: string }) {
  return (
    <>
      {/* 受け皿（鉢の口の半径の内側に収める） */}
      <mesh position={[0, 0.011, 0]} receiveShadow>
        <cylinderGeometry args={[radius - 0.012, radius - 0.03, 0.022, 32]} />
        <meshStandardMaterial color="#c9742a" />
      </mesh>
      <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius - 0.012, 0.012, 10, 32]} />
        <meshStandardMaterial color="#e48a33" />
      </mesh>
      <mesh position={[0, 0.344, 0]}>
        <cylinderGeometry args={[radius - 0.021, radius - 0.021, 0.009, 32]} />
        <meshStandardMaterial color="#4a3a2a" />
      </mesh>
      <mesh position={[0, 0.616, 0]}>
        <cylinderGeometry args={[0.009, 0.023, 0.55, 12]} />
        <meshStandardMaterial color={green} />
      </mesh>
      {Array.from({ length: 11 }, (_, i) => {
        const tier = Math.floor(i / 4)
        const angle = 1.17 - tier * 0.35
        return (
          <group key={i} rotation={[0, i * 2.4, 0]} position={[0, 0.47 + i * 0.038, 0]}>
            <group rotation={[0, 0, -angle]}>
              <mesh geometry={leaf} position={[0, 0.15, 0]} scale={[0.064, 0.18, 0.105]} castShadow>
                <meshStandardMaterial color={tier === 2 ? '#77da80' : green} roughness={0.9} />
              </mesh>
            </group>
          </group>
        )
      })}
    </>
  )
}
