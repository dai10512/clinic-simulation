/** 診察室：床・4面の壁・天井・窓・ドア・机・椅子（医師用と患者用）。すべて箱と板で組んだ仮の形。 */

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

type Opening = { center: number; width: number; bottom: number; top: number }

/**
 * 内側だけに面を向けた壁。外側からは透けるので、「全体を見る」の視点でも中が見える。
 * 開口部（窓・ドア）があれば、その周りを4枚に分けて貼る。
 */
function Wall({
  length,
  position,
  rotationY,
  color = '#f4f1ea',
  opening,
}: {
  length: number
  position: [number, number, number]
  rotationY: number
  color?: string
  opening?: Opening
}) {
  const pieces: { x: number; y: number; w: number; h: number }[] = []
  if (!opening) {
    pieces.push({ x: 0, y: WALL_H / 2, w: length, h: WALL_H })
  } else {
    const { center, width, bottom, top } = opening
    const left = center - width / 2
    const right = center + width / 2
    pieces.push({ x: (-length / 2 + left) / 2, y: WALL_H / 2, w: left + length / 2, h: WALL_H })
    pieces.push({ x: (right + length / 2) / 2, y: WALL_H / 2, w: length / 2 - right, h: WALL_H })
    if (bottom > 0) pieces.push({ x: center, y: bottom / 2, w: width, h: bottom })
    pieces.push({ x: center, y: (top + WALL_H) / 2, w: width, h: WALL_H - top })
  }
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {pieces.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, 0]} receiveShadow>
          <planeGeometry args={[p.w, p.h]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
      {/* 幅木 */}
      <mesh position={[0, 0.05, 0.005]}>
        <planeGeometry args={[length, 0.1]} />
        <meshStandardMaterial color="#9a8f80" />
      </mesh>
    </group>
  )
}

/** 窓：右の壁（x = +3）。外に空と海を置く */
const WINDOW: Opening = { center: 0.2, width: 1.8, bottom: 0.9, top: 2.1 }
function Window() {
  const frame = '#e8e8e8'
  const z = WINDOW.center
  const y = (WINDOW.bottom + WINDOW.top) / 2
  const h = WINDOW.top - WINDOW.bottom
  const x = ROOM_W / 2
  return (
    <group>
      {/* 枠（上下左右と、真ん中の縦の桟） */}
      {[
        [0, WINDOW.top, WINDOW.width + 0.08, 0.06],
        [0, WINDOW.bottom, WINDOW.width + 0.08, 0.06],
      ].map(([dz, yy, w, t], i) => (
        <mesh key={`h${i}`} position={[x - 0.03, yy, z + dz]}>
          <boxGeometry args={[0.08, t, w]} />
          <meshStandardMaterial color={frame} />
        </mesh>
      ))}
      {[-WINDOW.width / 2, 0, WINDOW.width / 2].map((dz, i) => (
        <mesh key={`v${i}`} position={[x - 0.03, y, z + dz]}>
          <boxGeometry args={[0.08, h, 0.05]} />
          <meshStandardMaterial color={frame} />
        </mesh>
      ))}
      {/* 窓台 */}
      <mesh position={[x - 0.1, WINDOW.bottom - 0.03, z]} receiveShadow>
        <boxGeometry args={[0.2, 0.04, WINDOW.width + 0.2]} />
        <meshStandardMaterial color={frame} />
      </mesh>
      {/* 外の景色：空と海 */}
      <mesh position={[x + 1.5, 2.2, z]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[8, 3]} />
        <meshBasicMaterial color="#9fd3f0" />
      </mesh>
      <mesh position={[x + 1.49, 0.6, z]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[8, 1.4]} />
        <meshBasicMaterial color="#2f8fb8" />
      </mesh>
      {/* 窓から入る光 */}
      <pointLight position={[x - 0.5, y, z]} intensity={1.5} distance={4} color="#fff6e0" />
    </group>
  )
}

/** ドア：手前の壁（z = +2.5）の左寄り */
const DOOR_X = -1.6
const DOOR: Opening = { center: -DOOR_X, width: 0.9, bottom: 0, top: 2.05 }
function Door() {
  const z = ROOM_D / 2
  return (
    <group position={[DOOR_X, 0, z]}>
      {/* ドアの板（少し奥に引っ込める） */}
      <mesh position={[0, DOOR.top / 2, 0.02]} castShadow>
        <boxGeometry args={[DOOR.width - 0.02, DOOR.top - 0.01, 0.04]} />
        <meshStandardMaterial color="#b08a62" />
      </mesh>
      {/* 枠 */}
      {[-DOOR.width / 2 - 0.03, DOOR.width / 2 + 0.03].map((x) => (
        <mesh key={x} position={[x, DOOR.top / 2, -0.01]}>
          <boxGeometry args={[0.06, DOOR.top + 0.06, 0.08]} />
          <meshStandardMaterial color="#e8e8e8" />
        </mesh>
      ))}
      <mesh position={[0, DOOR.top + 0.03, -0.01]}>
        <boxGeometry args={[DOOR.width + 0.12, 0.06, 0.08]} />
        <meshStandardMaterial color="#e8e8e8" />
      </mesh>
      {/* 取っ手 */}
      <mesh position={[DOOR.width / 2 - 0.1, 1.0, -0.03]}>
        <boxGeometry args={[0.12, 0.03, 0.04]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* 部屋の名前の札 */}
      <mesh position={[0, 2.25, -0.01]}>
        <boxGeometry args={[0.5, 0.14, 0.02]} />
        <meshStandardMaterial color="#2f6f55" />
      </mesh>
    </group>
  )
}

/** 天井と照明パネル（下からだけ見える） */
function Ceiling() {
  return (
    <group>
      <mesh position={[0, WALL_H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshStandardMaterial color="#fafafa" />
      </mesh>
      {[-1.2, 1.2].map((x) => (
        <mesh key={x} position={[x, WALL_H - 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.2, 0.5]} />
          <meshBasicMaterial color="#fffdf2" />
        </mesh>
      ))}
    </group>
  )
}

function Walls() {
  return (
    <group>
      <Wall length={ROOM_W} position={[0, 0, -ROOM_D / 2]} rotationY={0} />
      <Wall length={ROOM_W} position={[0, 0, ROOM_D / 2]} rotationY={Math.PI} opening={DOOR} />
      <Wall length={ROOM_D} position={[-ROOM_W / 2, 0, 0]} rotationY={Math.PI / 2} color="#eef3f2" />
      <Wall length={ROOM_D} position={[ROOM_W / 2, 0, 0]} rotationY={-Math.PI / 2} color="#eef3f2" opening={WINDOW} />
      <Window />
      <Door />
      <Ceiling />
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
      <Chair position={[-0.6, 0, -0.3]} rotationY={Math.PI / 4} color="#2f4f6f" />
      {/* 患者の椅子：医師と向かい合う */}
      <Chair position={[0.9, 0, 0.6]} rotationY={-Math.PI / 2} color="#7a8a4a" />
      <ExamBed />
    </group>
  )
}
