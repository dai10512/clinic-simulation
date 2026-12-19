/** 診察室：床・壁・机・椅子（医師用と患者用）。すべて箱で組んだ仮の形。 */

const ROOM_W = 6
const ROOM_D = 5
const WALL_H = 2.8

function Floor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[ROOM_W, ROOM_D]} />
      <meshStandardMaterial color="#c9b79c" />
    </mesh>
  )
}

function Walls() {
  return (
    <group>
      {/* 奥の壁 */}
      <mesh position={[0, WALL_H / 2, -ROOM_D / 2]} receiveShadow>
        <boxGeometry args={[ROOM_W, WALL_H, 0.1]} />
        <meshStandardMaterial color="#f4f1ea" />
      </mesh>
      {/* 左の壁 */}
      <mesh position={[-ROOM_W / 2, WALL_H / 2, 0]} receiveShadow>
        <boxGeometry args={[0.1, WALL_H, ROOM_D]} />
        <meshStandardMaterial color="#eef3f2" />
      </mesh>
    </group>
  )
}

function Desk({ position }: { position: [number, number, number] }) {
  const legH = 0.7
  const legs: [number, number][] = [
    [-0.65, -0.3],
    [0.65, -0.3],
    [-0.65, 0.3],
    [0.65, 0.3],
  ]
  return (
    <group position={position}>
      <mesh position={[0, legH + 0.025, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.05, 0.7]} />
        <meshStandardMaterial color="#8a6a4a" />
      </mesh>
      {legs.map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, legH / 2, z]} castShadow>
          <boxGeometry args={[0.05, legH, 0.05]} />
          <meshStandardMaterial color="#555" />
        </mesh>
      ))}
      {/* 机の上のモニター（カルテ用の仮の形） */}
      <mesh position={[0, legH + 0.3, -0.2]} castShadow>
        <boxGeometry args={[0.6, 0.38, 0.04]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, legH + 0.08, -0.2]} castShadow>
        <boxGeometry args={[0.08, 0.12, 0.08]} />
        <meshStandardMaterial color="#333" />
      </mesh>
    </group>
  )
}

function Chair({
  position,
  rotationY = 0,
  color,
}: {
  position: [number, number, number]
  rotationY?: number
  color: string
}) {
  const seatH = 0.45
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, seatH, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 0.06, 0.45]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* 背もたれ（-z 側） */}
      <mesh position={[0, seatH + 0.25, -0.2]} castShadow>
        <boxGeometry args={[0.45, 0.45, 0.05]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* 支柱と脚 */}
      <mesh position={[0, seatH / 2, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, seatH, 12]} />
        <meshStandardMaterial color="#444" />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.04, 16]} />
        <meshStandardMaterial color="#444" />
      </mesh>
    </group>
  )
}

/** 診察用ベッド（壁ぎわ） */
function ExamBed() {
  return (
    <group position={[-2.2, 0, -1.2]}>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.15, 1.9]} />
        <meshStandardMaterial color="#6fa3a0" />
      </mesh>
      <mesh position={[0, 0.24, 0]} castShadow>
        <boxGeometry args={[0.7, 0.48, 1.7]} />
        <meshStandardMaterial color="#b8b8b8" />
      </mesh>
    </group>
  )
}

export function ExamRoom() {
  return (
    <group>
      <Floor />
      <Walls />
      <Desk position={[-0.6, 0, -1.2]} />
      {/* 医師の椅子：机の手前、患者のほうを向く */}
      <Chair position={[-0.6, 0, -0.3]} rotationY={Math.PI / 2 + 0.6} color="#2f4f6f" />
      {/* 患者の椅子：医師と向かい合う */}
      <Chair position={[0.9, 0, 0.6]} rotationY={-Math.PI / 2} color="#7a8a4a" />
      <ExamBed />
    </group>
  )
}
