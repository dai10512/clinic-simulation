import { Foliage } from './parts/Foliage'
import { softBox } from './parts/softBox'
/** 診察室の外：廊下と受付・待合（間取りは layout.ts の ROOMS・OBSTACLES） */
import { Suspense, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshStandardMaterial, type Group } from 'three'
import { DOOR, WALL_H, Wall, type Opening } from './ExamRoom'
import { EXAM_DOOR, ROOMS } from './layout'
import { Nurse } from './Nurse'
import { useDoor } from './doctorState'
import { Hotspot } from './parts/Hotspot'
import { Sign } from './parts/Sign'
import { Prop } from './models/Prop'
import { useVisualStyle } from './visualStyle'

// 開発中だけ、確認用スクリプトからドアを開け閉めできるようにする
if (import.meta.env.DEV) (window as unknown as { __door: typeof useDoor }).__door = useDoor

const { corridor, lobby } = ROOMS
const WALL_Z = corridor.z0 // 診察室の手前の壁（廊下側から見る）

/** 箱の形と色ごとの材質は、使い回す（描画の負担を減らす） */
const MATS = new Map<string, MeshStandardMaterial>()
function mat(c: string) {
  let m = MATS.get(c)
  if (!m) MATS.set(c, (m = new MeshStandardMaterial({ color: c })))
  return m
}

/** 静的な箱。影は受けるだけ（落とさない）。flat は影も受けない */
function Box({
  p,
  s,
  c,
  r,
  flat,
}: {
  flat?: boolean
  p: [number, number, number]
  s: [number, number, number]
  c: string
  r?: [number, number, number]
}) {
  return <mesh position={p} rotation={r} geometry={softBox(s)} material={mat(c)} receiveShadow={!flat} />
}

/** 床・天井・天井の照明パネル（矩形 r を覆う） */
function FloorCeiling({ x0, x1, z0, z1, floor, panels }: { x0: number; x1: number; z0: number; z1: number; floor: string; panels: [number, number][] }) {
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  return (
    <group>
      <mesh position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[x1 - x0, z1 - z0]} />
        <meshStandardMaterial color={floor} />
      </mesh>
      <mesh position={[cx, WALL_H, cz]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[x1 - x0, z1 - z0]} />
        <meshStandardMaterial color="#fafafa" />
      </mesh>
      {panels.map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, WALL_H - 0.01, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.0, 0.4]} />
          <meshBasicMaterial color="#fffdf2" />
        </mesh>
      ))}
    </group>
  )
}

/**
 * 診察室のドア（廊下側の壁 z = 2.5）。蝶番は西の端（x = -2.05、棚のある壁側）で、開くと部屋の中（-z 側）へ振れる。
 * クリックで開け閉め。ぬるっと動くように、角度を毎フレーム目標へ近づける。
 */
const HINGE_X = EXAM_DOOR.x - EXAM_DOOR.width / 2
const OPEN_ANGLE = Math.PI / 2 - 0.08
function ExamDoor() {
  const open = useDoor((s) => s.open)
  const toggle = useDoor((s) => s.toggle)
  const hinge = useRef<Group>(null)
  useFrame((_, delta) => {
    const g = hinge.current
    if (!g) return
    const target = open ? OPEN_ANGLE : 0
    g.rotation.y += (target - g.rotation.y) * (1 - Math.exp(-7 * delta))
  })
  const w = EXAM_DOOR.width
  const h = EXAM_DOOR.height
  const frame = '#fff9ed'
  return (
    <group>
      {/* 枠 */}
      <group position={[EXAM_DOOR.x, 0, WALL_Z]}>
        {[-w / 2 - 0.03, w / 2 + 0.03].map((x) => (
          <Box key={x} p={[x, h / 2, 0]} s={[0.06, h + 0.06, 0.1]} c={frame} />
        ))}
        <Box p={[0, h + 0.03, 0]} s={[w + 0.12, 0.06, 0.1]} c={frame} />
      </group>
      {/* ドアの板：蝶番まわりに回る */}
      <group ref={hinge} position={[HINGE_X, 0, WALL_Z]}>
        <Box flat p={[w / 2, h / 2, -0.02]} s={[w - 0.02, h - 0.01, 0.04]} c="#e48a33" />
        {/* 両面の飾り：上下2枚の浮き出た鏡板（少し濃い橙）と、すその蹴り板。取っ手の高さは空ける */}
        {[0.002, -0.042].map((z) => (
          <group key={z}>
            <Box flat p={[w / 2, (1.12 + h - 0.14) / 2, z]} s={[w - 0.26, h - 1.26, 0.012]} c="#d67f2e" />
            <Box flat p={[w / 2, 0.59, z]} s={[w - 0.26, 0.58, 0.012]} c="#d67f2e" />
            <Box flat p={[w / 2, 0.11, z]} s={[w - 0.06, 0.18, 0.01]} c="#c0c0c0" />
          </group>
        ))}
        {/* 取っ手（両面） */}
        <mesh position={[w - 0.08, 1, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 0.08, 32]} />
          <meshStandardMaterial color="#c0c0c0" />
        </mesh>
        {/* レバー（両面）：丸い座から出る首と、丸棒の握り */}
        {[0.035, -0.075].map((z) => (
          <group key={z}>
            <mesh position={[w - 0.08, 1.0, z - Math.sign(z + 0.02) * 0.008]} rotation={[Math.PI / 2, 0, 0]} material={mat('#c0c0c0')}>
              <cylinderGeometry args={[0.011, 0.011, 0.02, 16]} />
            </mesh>
            <mesh position={[w - 0.13, 1.0, z]} rotation={[0, 0, Math.PI / 2]} material={mat('#c0c0c0')}>
              <capsuleGeometry args={[0.012, 0.1, 6, 16]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* クリックの的：閉じているときはドアの面、開いているときは振れた板の位置 */}
      <Hotspot
        position={open ? [HINGE_X + 0.0, 0, WALL_Z - EXAM_DOOR.width / 2] : [EXAM_DOOR.x, 0, WALL_Z]}
        size={open ? [0.2, h, EXAM_DOOR.width] : [w, h, 0.2]}
        label={open ? 'クリックで閉める' : 'クリックで開ける'}
        labelY={open ? h + 0.1 : h + 0.1}
        onActivate={toggle}
      />
      {/* 開いているときは、廊下側からも押せるよう、戸口の面にも的を置く */}
      {open && (
        <Hotspot
          position={[EXAM_DOOR.x, 0, WALL_Z]}
          size={[w, h, 0.2]}
          label="クリックで閉める"
          labelY={h + 0.1}
          onActivate={toggle}
        />
      )}
      {/* 廊下側の部屋名 */}
      <Sign text="診察室" position={[EXAM_DOOR.x, 2.35, WALL_Z + 0.015]} width={0.6} height={0.18} />
    </group>
  )
}

const PLANT_LEAF = '#48bd80'
function Plant({ position }: { position: [number, number, number] }) {
  const asset = useVisualStyle((v) => v.style) === 'assets'
  if (!asset) return <PlantPrimitive position={position} />
  return (
    <Suspense fallback={<PlantPrimitive position={position} />}>
      <group position={position}>
        <Prop name="plant" size={{ h: 1.1 }} />
      </group>
    </Suspense>
  )
}
function PlantPrimitive({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.17, 0]}>
        <cylinderGeometry args={[0.15, 0.12, 0.34, 32]} />
        <meshStandardMaterial color="#e48a33" />
      </mesh>
      <Foliage radius={0.15} green={PLANT_LEAF} />
    </group>
  )
}

/** 待合の長椅子。ローカルの +z が背もたれ側、座る人は -z を向く。座面の高さは 0.5 */
function Bench(props: { position: [number, number, number]; width: number; color?: string }) {
  const asset = useVisualStyle((v) => v.style) === 'assets'
  if (!asset) return <BenchPrimitive {...props} />
  return (
    <Suspense fallback={<BenchPrimitive {...props} />}>
      <group position={props.position} rotation={[0, Math.PI, 0]}>
        {/* 素材の向きは +z が前。座る人は -z を向くので回してある。座面の高さ 0.5 に合わせる */}
        <Prop name="bench" size={{ w: props.width, h: 0.9, d: 0.5 }} stretch />
      </group>
    </Suspense>
  )
}
function BenchPrimitive({ position, width, color = '#168ac2' }: { position: [number, number, number]; width: number; color?: string }) {
  const legs = [-width / 2 + 0.1, width / 2 - 0.1]
  // 1人ぶんずつのクッションに分ける（全体の幅・奥行き・座面の高さ 0.5 は元のまま）
  const n = Math.max(1, Math.round(width / 0.65))
  const pad = width / n
  const pads = Array.from({ length: n }, (_, i) => -width / 2 + pad * (i + 0.5))
  return (
    <group position={position}>
      {pads.map((x) => (
        <group key={x}>
          {/* 座面のクッション */}
          <Box p={[x, 0.455, -0.005]} s={[pad - 0.02, 0.09, 0.49]} c={color} />
          {/* 背もたれ */}
          <Box p={[x, 0.8, 0.225]} s={[pad - 0.02, 0.4, 0.06]} c={color} />
        </group>
      ))}
      {/* 座面を受ける金属の枠 */}
      <Box p={[0, 0.395, 0]} s={[width - 0.12, 0.035, 0.34]} c="#555" />
      {legs.map((x) => (
        <group key={x}>
          {/* 脚：支柱と、前後に伸びる足 */}
          <mesh position={[x, 0.21, 0]} material={mat('#555')} receiveShadow>
            <cylinderGeometry args={[0.024, 0.024, 0.36, 20]} />
          </mesh>
          <Box p={[x, 0.022, 0]} s={[0.05, 0.036, 0.44]} c="#555" />
          {[-0.2, 0.2].map((z) => (
            <mesh key={z} position={[x, 0.008, z]} material={mat('#2a2a2a')}>
              <cylinderGeometry args={[0.022, 0.026, 0.016, 16]} />
            </mesh>
          ))}
          {/* 背もたれの支え */}
          <Box p={[x, 0.52, 0.222]} s={[0.04, 0.26, 0.03]} c="#555" />
        </group>
      ))}
    </group>
  )
}

/** 受付カウンターとその上の小物。カウンターの奥（-z）側に受付の人が立つ */
function Reception() {
  return (
    <group>
      {/* カウンター（x -7.6..-4.4, z -1.3..-0.7） */}
      <group position={[-6, 0, -1.0]}>
        <Box p={[0, 0.5, 0]} s={[3.2, 1.0, 0.6]} c="#fff9ed" />
        <Box p={[0, 1.025, 0]} s={[3.3, 0.05, 0.7]} c="#e48a33" />
        <Box p={[0, 0.45, 0.305]} s={[3.0, 0.7, 0.012]} c="#2f6f55" />
        {/* 天板の前のふち（丸い見切り）・前板の仕切りと帯・足元の巾木 */}
        <mesh position={[0, 1.025, 0.326]} rotation={[0, 0, Math.PI / 2]} material={mat('#e48a33')}>
          <capsuleGeometry args={[0.024, 3.25, 6, 16]} />
        </mesh>
        {[-1.5, -0.5, 0.5, 1.5].map((x) => (
          <Box key={x} p={[x, 0.45, 0.312]} s={[0.03, 0.7, 0.016]} c="#fff9ed" />
        ))}
        <Box p={[0, 0.815, 0.312]} s={[3.03, 0.03, 0.016]} c="#fff9ed" />
        <Box p={[0, 0.085, 0.312]} s={[3.03, 0.03, 0.016]} c="#fff9ed" />
        <Box p={[0, 0.035, 0.304]} s={[3.2, 0.07, 0.012]} c="#555" />
        {/* 卓上の案内スタンド（文字なし） */}
        <group position={[-0.3, 1.05, 0.2]}>
          <Box p={[0, 0.008, 0]} s={[0.17, 0.016, 0.07]} c="#555" />
          <Box p={[0, 0.075, -0.005]} s={[0.16, 0.12, 0.01]} c="#fff9ed" r={[-0.22, 0, 0]} />
          <Box p={[0, 0.112, 0.01]} s={[0.16, 0.03, 0.012]} c="#35caba" r={[-0.22, 0, 0]} />
        </group>
        {/* ペントレー */}
        <group position={[0.5, 1.05, 0.24]}>
          <Box p={[0, 0.008, 0]} s={[0.2, 0.016, 0.07]} c="#555" />
          {([[-0.012, '#126ca7'], [0.014, '#e48a33']] as const).map(([z, c]) => (
            <mesh key={c} position={[0, 0.022, z]} rotation={[0, 0, Math.PI / 2]} material={mat(c)}>
              <capsuleGeometry args={[0.005, 0.13, 4, 10]} />
            </mesh>
          ))}
        </group>
        {/* PC：画面は受付の人（-z）側を向く */}
        <group position={[-0.9, 1.05, 0.05]}>
          <Box p={[0, 0.3, 0]} s={[0.5, 0.32, 0.03]} c="#222" />
          <mesh position={[0, 0.3, -0.017]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.44, 0.26]} />
            <meshBasicMaterial color="#299edc" />
          </mesh>
          <Box p={[0, 0.1, 0]} s={[0.06, 0.2, 0.06]} c="#333" />
          <Box p={[0, 0.01, -0.02]} s={[0.2, 0.02, 0.14]} c="#333" />
          <Box p={[0, 0.01, -0.2]} s={[0.4, 0.02, 0.13]} c="#2a2a2a" />
        </group>
        {/* 書類 */}
        <Box p={[0.1, 1.07, 0.0]} s={[0.3, 0.04, 0.22]} c="#fff9ed" />
        <Box p={[0.12, 1.1, 0.01]} s={[0.3, 0.02, 0.22]} c="#e9e4d4" r={[0, 0.2, 0]} />
        <Box p={[0.5, 1.07, -0.05]} s={[0.22, 0.03, 0.3]} c="#fff9ed" r={[0, -0.15, 0]} />
        {/* 呼び鈴 */}
        <mesh position={[0.9, 1.1, 0.15]}>
          <cylinderGeometry args={[0.005, 0.07, 0.07, 20]} />
          <meshStandardMaterial color="#c9a227" metalness={0.7} roughness={0.3} />
        </mesh>
        <Box p={[0.9, 1.065, 0.15]} s={[0.16, 0.02, 0.16]} c="#555" />
        {/* 手指消毒のボトル（ラベルなし） */}
        <group position={[1.35, 1.05, 0.1]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.2, 20]} />
            <meshStandardMaterial color="#e8f2f6" transparent opacity={0.9} />
          </mesh>
          <Box p={[0, 0.22, 0]} s={[0.03, 0.04, 0.03]} c="#126ca7" />
          <Box p={[0.03, 0.245, 0]} s={[0.07, 0.015, 0.02]} c="#126ca7" />
        </group>
      </group>
      {/* カウンターの奥の棚（x -7.6..-4.4, z -2.5..-2.0） */}
      <group position={[-6, 0, -2.25]}>
        <Box p={[0, 0.45, 0]} s={[3.2, 0.9, 0.5]} c="#a8e8ef" />
        {[-1.2, -0.9, -0.6, 0.4, 0.7, 1.1].map((x, i) => (
          <Box key={x} p={[x, 1.0, 0.05]} s={[0.1, 0.22, 0.3]} c={['#48bd80', '#35caba', '#e48a33'][i % 3]} />
        ))}
      </group>
      {/* 受付の人（カウンターと棚のあいだ） */}
      <Nurse position={[-6.9, 0, -1.65]} rotation={[0, 0, 0]} />
      {/* 天井から吊った札 */}
      {[-0.35, 0.35].map((dx) => (
        <Box key={dx} p={[-6 + dx, (WALL_H + 2.15) / 2 + 0.05, -0.55]} s={[0.012, WALL_H - 2.15 - 0.1, 0.012]} c="#888" />
      ))}
      <Sign text="受付" position={[-6, 2.15, -0.55]} width={0.8} height={0.24} />
    </group>
  )
}

/** 壁掛けテレビ（西の壁 x = -9）。映るのは色の帯だけ */
function WallTV() {
  return (
    <group position={[lobby.x0 + 0.04, 1.75, 3.2]} rotation={[0, Math.PI / 2, 0]}>
      <Box p={[0, 0, 0]} s={[1.3, 0.76, 0.06]} c="#1c1c1c" />
      <mesh position={[0, 0, 0.032]}>
        <planeGeometry args={[1.2, 0.66]} />
        <meshBasicMaterial color="#2c4a66" />
      </mesh>
      <mesh position={[0, -0.12, 0.034]}>
        <planeGeometry args={[1.2, 0.25]} />
        <meshBasicMaterial color="#35caba" />
      </mesh>
    </group>
  )
}

/** 雑誌の棚（西の壁ぎわ、x -8.85..-8.35 z 4.2..5.0） */
function MagazineRack() {
  return (
    <group position={[-8.6, 0, 4.6]}>
      <Box p={[0, 0.5, 0]} s={[0.5, 1.0, 0.8]} c="#f5ae51" />
      {[0.25, 0.55, 0.85].map((y, i) => (
        <group key={y}>
          <Box p={[0.02, y, 0]} s={[0.4, 0.02, 0.72]} c="#e48a33" />
          {[-0.24, -0.08, 0.08, 0.24].map((z, j) => (
            <Box key={z} p={[0.04, y + 0.1, z]} s={[0.22, 0.2, 0.1]} c={['#ff5042', '#35caba', '#ffbe42', '#48bdf0'][(i + j) % 4]} r={[0, 0, -0.2]} />
          ))}
        </group>
      ))}
    </group>
  )
}

/** 出入口の玄関ドア（ガラス）と、外の明るさ。壁は z = 6.5 */
const ENTRANCE: Opening = { center: 0, width: 1.8, bottom: 0, top: 2.2 }
function Entrance() {
  const z = lobby.z1
  const x = -6
  return (
    <group>
      {/* 枠 */}
      {[-0.93, 0, 0.93].map((dx) => (
        <Box key={dx} p={[x + dx, 1.1, z - 0.02]} s={[0.06, 2.2, 0.08]} c="#555" />
      ))}
      <Box p={[x, 2.23, z - 0.02]} s={[1.92, 0.06, 0.08]} c="#555" />
      {/* ガラス戸（2枚、うっすら青） */}
      {[-0.46, 0.46].map((dx) => (
        <mesh key={dx} position={[x + dx, 1.1, z - 0.02]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.86, 2.2]} />
          <meshBasicMaterial color="#cfe6f2" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      ))}
      {[-0.46, 0.46].map((dx) => (
        <Box key={`h${dx}`} p={[x + dx * 0.2, 1.0, z - 0.06]} s={[0.025, 0.4, 0.03]} c="#c0c0c0" />
      ))}
      {/* 足ふきマット */}
      <Box p={[x, 0.008, z - 0.6]} s={[1.4, 0.016, 0.8]} c="#4a4a52" />
      <Box p={[x, 0.017, z - 0.6]} s={[1.2, 0.004, 0.6]} c="#5a6a78" />
    </group>
  )
}

/** 廊下の長椅子（奥の壁ぎわ、x 0.3..1.7）。背もたれは壁側（+z） */
function CorridorBench() {
  return <Bench position={[1.0, 0, 4.25]} width={1.4} color="#48bd80" />
}

/** 手すり：壁から少し離して、高さ 0.9 に通す（x 方向） */
function Handrail({ x0, x1, z, dir }: { x0: number; x1: number; z: number; dir: 1 | -1 }) {
  const len = x1 - x0
  const cx = (x0 + x1) / 2
  return (
    <group>
      <mesh position={[cx, 0.9, z + dir * 0.06]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, len, 20]} />
        <meshStandardMaterial color="#ffe9bf" />
      </mesh>
      {[x0 + 0.1, cx, x1 - 0.1].map((x) => (
        <Box key={x} p={[x, 0.9, z + dir * 0.03]} s={[0.03, 0.03, 0.06]} c="#888" />
      ))}
    </group>
  )
}

export function Hallway() {
  const midX = -6
  return (
    <group>
      {/* 床・天井・照明 */}
      <FloorCeiling x0={corridor.x0} x1={corridor.x1} z0={corridor.z0} z1={corridor.z1} floor="#ffdfaa" panels={[[-1.2, 3.5], [1.2, 3.5]]} />
      <FloorCeiling x0={lobby.x0} x1={lobby.x1} z0={lobby.z0} z1={lobby.z1} floor="#ffe9bf" panels={[[midX, 0.8], [midX, 2.8], [midX, 4.8]]} />
      {/* 光源は2つだけ（廊下と待合に1つずつ）。あとは環境光と、光って見える天井パネルで足りる */}
      <pointLight position={[0, 2.4, 3.5]} intensity={2.0} distance={7} decay={1.6} color="#fff6e8" />
      <pointLight position={[-6, 2.4, 2.5]} intensity={3.0} distance={10} decay={1.6} color="#fff6e8" />

      {/* 廊下の壁：診察室の手前の壁（廊下側の面。ドアの開口つき）、奥の壁、東の端 */}
      <Wall length={6} position={[0, 0, WALL_Z]} rotationY={0} opening={DOOR} color="#fff9ed" />
      <Wall length={6} position={[0, 0, corridor.z1]} rotationY={Math.PI} color="#fff9ed" />
      <Wall length={2} position={[corridor.x1, 0, 3.5]} rotationY={-Math.PI / 2} color="#fffcef" />
      {/* 待合の壁：西・北・南（出入口つき）・東（廊下へ開く） */}
      <Wall length={9} position={[lobby.x0, 0, 2]} rotationY={Math.PI / 2} color="#fffcef" />
      <Wall length={6} position={[midX, 0, lobby.z0]} rotationY={0} />
      <Wall length={6} position={[midX, 0, lobby.z1]} rotationY={Math.PI} opening={ENTRANCE} />
      <Wall
        length={9}
        position={[lobby.x1, 0, 2]}
        rotationY={-Math.PI / 2}
        opening={{ center: 1.5, width: 2, bottom: 0, top: WALL_H }}
        color="#fff9ed"
      />

      {/* 診察室のドア */}
      <ExamDoor />

      {/* 廊下 */}
      <Handrail x0={-0.95} x1={2.9} z={WALL_Z} dir={1} />
      <Handrail x0={-2.9} x1={0.2} z={corridor.z1} dir={-1} />
      <CorridorBench />
      <Sign text="待合" position={[-2.2, 2.2, corridor.z1 - 0.015]} rotationY={Math.PI} width={0.6} height={0.18} />

      {/* 待合 */}
      <Reception />
      <Bench position={[-6.3, 0, 1.6]} width={2.6} />
      <Bench position={[-6.3, 0, 3.0]} width={2.6} />
      <WallTV />
      <MagazineRack />
      <Plant position={[-8.6, 0, -2.1]} />
      <Plant position={[-3.5, 0, 6.1]} />
      <Entrance />
      {/* 待合の札：入り口のほうへ向けて吊る */}
      {[-0.3, 0.3].map((dx) => (
        <Box key={dx} p={[-6.3 + dx, (WALL_H + 2.2) / 2 + 0.05, 4.2]} s={[0.012, WALL_H - 2.2 - 0.1, 0.012]} c="#888" />
      ))}
      <Sign text="待合" position={[-6.3, 2.2, 4.2]} width={0.7} height={0.2} />
    </group>
  )
}
