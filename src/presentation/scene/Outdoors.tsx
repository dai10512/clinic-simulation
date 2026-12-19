/**
 * 屋外：駐車場・小さな植え込み・石畳の通路・低い塀と生け垣・ポール看板・自転車置き場・建物の外壁。
 * 範囲は layout.ts の OUTDOOR（x -14〜8、z 6.5〜20）。玄関（待合の南の壁 z = 6.5、x = -6）から出る。
 *
 * 描画を軽くするため、同じ形はジオメトリと素材を共有し、数が多いものは InstancedMesh にまとめる。
 * 点光源は足さない（街灯は emissive の素材で光って見せる）。影は使わない。
 */
import { useEffect, useMemo } from 'react'
import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type Material,
  type MeshStandardMaterialParameters,
  type Texture,
} from 'three'
import { WALL_H } from './ExamRoom'
import { Instanced, type Item } from './parts/Instanced'
import { Sign } from './parts/Sign'

// ── 共有のジオメトリと素材 ──
const BOX = new BoxGeometry(1, 1, 1)
const PLANE = new PlaneGeometry(1, 1)
const SPHERE = new SphereGeometry(1, 24, 16)
const CYL = new CylinderGeometry(0.5, 0.5, 1, 10)
const WHEEL = new TorusGeometry(0.28, 0.025, 6, 16)
const HOOP = new TorusGeometry(0.4, 0.02, 6, 14, Math.PI)

const std = (color: string, extra: MeshStandardMaterialParameters = {}) =>
  new MeshStandardMaterial({ color, ...extra })
const WHITE = std('#ffffff') // 色は items の c で決める
const M = {
  lawn: std('#88dc77'),
  road: std('#55585e'),
  curb: std('#c9c4b8'),
  ext: std('#fff9ed'),
  canopy: std('#4a5560'),
  post: std('#8d8f94'),
  bedEdge: std('#e48a33'),
  dark: std('#2c3a46'),
  hill: std('#afea88'),
  lampHead: std('#fff2c0', { emissive: '#ffe9a0', emissiveIntensity: 1.3 }),
  line: std('#f4f4f0'),
}

/** 乱数（毎回同じ並びになる） */
function rng(seed: number) {
  let s = seed
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}

/** 床に敷く板（大きさ w×d、中心 x・z、高さ y） */
function Flat({ x, z, w, d, y = 0, material }: { x: number; z: number; w: number; d: number; y?: number; material: Material }) {
  return <mesh geometry={PLANE} material={material} position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} />
}

/** canvas から作る質感（作り直すときは古い画像を GPU から外す） */
function useCanvasTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number, repeat?: [number, number]) {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d')!, w, h)
    const t = new CanvasTexture(canvas)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 4
    if (repeat) {
      t.wrapS = t.wrapT = RepeatWrapping
      t.repeat.set(...repeat)
    }
    return t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}
const texMat = (map: Texture) => new MeshStandardMaterial({ map })

// ── 駐車場 ──
/** アスファルトの範囲（x -5.1〜8、z 9〜20）。白線・車いすの区画・矢印は、1枚の canvas に描く */
const LOT = { x0: -5.1, x1: 8, z0: 9, z1: 20 }
const S = 60 // canvas の 1m あたりの画素数
const ROW1 = { z0: 9, z1: 13 } // 建物の側の列（車は建物へ頭を向ける）
const ROW2 = { z0: 16.2, z1: 19.75 } // 奥の列（車は生け垣へ頭を向ける）
const ROW1_LINES = [-5.05, -1.6, 0.9, 3.4, 5.9]
const ROW2_LINES = [-5.05, -2.6, -0.1, 2.4, 4.9, 7.4]

function drawLot(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const X = (x: number) => (x - LOT.x0) * S
  const Z = (z: number) => (z - LOT.z0) * S
  ctx.fillStyle = '#4b4e54'
  ctx.fillRect(0, 0, w, h)
  // 路面のざらつき
  const r = rng(7)
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'
    ctx.fillRect(r() * w, r() * h, 2 + r() * 8, 2 + r() * 6)
  }
  // 車いす用の区画（青）
  ctx.fillStyle = '#2a63b0'
  ctx.fillRect(X(-4.95), Z(9.1), 3.3 * S, 3.8 * S)
  ctx.strokeStyle = '#f4f4f0'
  ctx.lineWidth = 0.1 * S
  ctx.lineCap = 'butt'
  const line = (x0: number, z0: number, x1: number, z1: number) => {
    ctx.beginPath()
    ctx.moveTo(X(x0), Z(z0))
    ctx.lineTo(X(x1), Z(z1))
    ctx.stroke()
  }
  for (const x of ROW1_LINES) line(x, ROW1.z0 + 0.05, x, ROW1.z1)
  line(ROW1_LINES[0], ROW1.z1, ROW1_LINES[ROW1_LINES.length - 1], ROW1.z1)
  for (const x of ROW2_LINES) line(x, ROW2.z0, x, ROW2.z1)
  line(ROW2_LINES[0], ROW2.z0, ROW2_LINES[ROW2_LINES.length - 1], ROW2.z0)
  // 車いすのマーク（白）
  const cx = X(-3.35)
  const cz = Z(10.9)
  ctx.lineWidth = 0.07 * S
  ctx.fillStyle = '#f4f4f0'
  ctx.beginPath()
  ctx.arc(cx - 0.05 * S, cz - 0.62 * S, 0.1 * S, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath() // 背中から座面、足
  ctx.moveTo(cx - 0.05 * S, cz - 0.45 * S)
  ctx.lineTo(cx - 0.05 * S, cz + 0.05 * S)
  ctx.lineTo(cx + 0.4 * S, cz + 0.05 * S)
  ctx.lineTo(cx + 0.5 * S, cz + 0.45 * S)
  ctx.stroke()
  ctx.beginPath() // 腕
  ctx.moveTo(cx - 0.05 * S, cz - 0.25 * S)
  ctx.lineTo(cx + 0.3 * S, cz - 0.25 * S)
  ctx.stroke()
  ctx.beginPath() // 車輪
  ctx.arc(cx - 0.05 * S, cz + 0.28 * S, 0.34 * S, Math.PI * 0.45, Math.PI * 1.9)
  ctx.stroke()
  ctx.font = `bold ${0.26 * S}px 'Hiragino Sans', 'Noto Sans JP', sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('車いす専用', cx, Z(12.3))
  // 車路の矢印（東向き）
  ctx.fillStyle = '#e8e8e0'
  for (const ax of [-2.5, 1.5, 5.5]) {
    ctx.fillRect(X(ax - 0.6), Z(14.6) - 0.07 * S, 1.0 * S, 0.14 * S)
    ctx.beginPath()
    ctx.moveTo(X(ax + 0.4), Z(14.6) - 0.3 * S)
    ctx.lineTo(X(ax + 0.95), Z(14.6))
    ctx.lineTo(X(ax + 0.4), Z(14.6) + 0.3 * S)
    ctx.fill()
  }
}

function Lot() {
  const tex = useCanvasTexture(drawLot, Math.round((LOT.x1 - LOT.x0) * S), Math.round((LOT.z1 - LOT.z0) * S))
  const mat = useMemo(() => texMat(tex), [tex])
  return <Flat x={(LOT.x0 + LOT.x1) / 2} z={(LOT.z0 + LOT.z1) / 2} w={LOT.x1 - LOT.x0} d={LOT.z1 - LOT.z0} y={0.006} material={mat} />
}

// ── 石畳（通路と歩道） ──
function drawStone(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#8d887c'
  ctx.fillRect(0, 0, w, h)
  const r = rng(3)
  const n = 3
  const cell = w / n
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const v = 178 + Math.round(r() * 30)
      ctx.fillStyle = `rgb(${v},${v - 4},${v - 12})`
      ctx.fillRect(i * cell + 4, j * cell + 4, cell - 8, cell - 8)
    }
  }
}

function Paving({ x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }) {
  const tile = 1.2 // 石畳の1枚（3×3個）の実寸
  const tex = useCanvasTexture(drawStone, 192, 192, [(x1 - x0) / tile, (z1 - z0) / tile])
  const mat = useMemo(() => texMat(tex), [tex])
  return <Flat x={(x0 + x1) / 2} z={(z0 + z1) / 2} w={x1 - x0} d={z1 - z0} y={0.008} material={mat} />
}

// ── 並べるものの一覧（ワールド座標） ──
type V3 = [number, number, number]
/** 原点 (ox, oz)、向き yaw の物の、ローカル (lx, lz) の世界の位置 */
const at = (ox: number, oz: number, yaw: number, lx: number, lz: number, y: number): V3 => [
  ox + lx * Math.cos(yaw) + lz * Math.sin(yaw),
  y,
  oz - lx * Math.sin(yaw) + lz * Math.cos(yaw),
]

/** 生け垣（境界の内側に厚さ0.5で立てる）。建物と接する所までつなぐ */
const HEDGE_C = '#33b575'
const WALL_C = '#ffebc4'
const HEDGES: Item[] = [
  { p: [-14, 0.45, 13.25], s: [0.5, 0.9, 13.5], c: HEDGE_C }, // 西
  { p: [8, 0.45, 13.75], s: [0.5, 0.9, 12.5], c: HEDGE_C }, // 東
  // 南（道路側）は低いブロック塀。x -7〜-5 が出入口
  { p: [-10.5, 0.3, 20], s: [7, 0.6, 0.3], c: WALL_C },
  { p: [1.5, 0.3, 20], s: [13, 0.6, 0.3], c: WALL_C },
  { p: [-11.5, 0.45, 6.5], s: [5, 0.9, 0.5], c: HEDGE_C }, // 待合の西の角まで
  { p: [5.8, 0.45, 7.5], s: [4.4, 0.9, 0.5], c: HEDGE_C }, // 東の角から建物の前面へ
  // 仮：スタッフルーム・お手洗い・検査室ができたら消す（その前面が z = 7.5 に立つ）
  { p: [0.3, 0.45, 7.5], s: [6.6, 0.9, 0.5], c: HEDGE_C },
  // 門の柱
  { p: [-7, 0.4, 20], s: [0.4, 0.8, 0.4], c: WALL_C },
  { p: [-5, 0.4, 20], s: [0.4, 0.8, 0.4], c: WALL_C },
]

const TREES: [number, number][] = [[-8.6, 8.6], [-12.6, 17.6]]
const TREE_TRUNKS: Item[] = TREES.map(([x, z]) => ({ p: [x, 1.0, z], s: [0.3, 2.0, 0.3], c: '#c97b35' }))
const TREE_CROWNS: Item[] = TREES.flatMap(([x, z], i) => [
  { p: [x, 3.2, z] as V3, s: [1.7, 1.3, 1.7] as V3, c: ['#48bd80', '#55cb86', '#30ae80'][i % 3] },
  { p: [x + 0.4, 4.0, z - 0.2] as V3, s: [1.1, 1.0, 1.1] as V3, c: ['#72d986', '#48bd80', '#8bdd78'][i % 3] },
])
const SHRUBS: Item[] = [[-8.5, 7.0], [-7.8, 7.0], [-4.2, 7.0], [-3.6, 7.0], [-13.3, 10], [-13.3, 12], [-13.3, 19.2], [-12.0, 19.3], [-9.8, 19.3]].map(([x, z], i) => ({
  p: [x, 0.3, z] as V3,
  s: [0.42, 0.34, 0.42] as V3,
  c: ['#48bd80', '#68d87b', '#32ae76'][i % 3],
}))

/** 玄関わきのプランター（花つきの低い箱）。木の箱＋緑 */
const PLANTERS: Item[] = [
  { p: [-7.4, 0.25, 7.25], s: [0.7, 0.5, 0.45], c: '#e48a33' },
  { p: [-4.6, 0.25, 7.25], s: [0.7, 0.5, 0.45], c: '#e48a33' },
]
const PLANTER_TOPS: Item[] = [
  { p: [-7.4, 0.58, 7.25], s: [0.36, 0.2, 0.26], c: '#48bd80' },
  { p: [-4.6, 0.58, 7.25], s: [0.36, 0.2, 0.26], c: '#55cb86' },
]

/** 車：軽自動車の大きさ（1.48×3.4）。ローカルの +z が前 */
const CARS: { x: number; z: number; yaw: number; c: string }[] = [
  { x: -0.35, z: 11.05, yaw: Math.PI, c: '#f2f2ee' },
  { x: 4.65, z: 11.05, yaw: Math.PI, c: '#7fa6c8' },
  { x: -1.35, z: 17.75, yaw: 0, c: '#ff5042' },
  { x: 6.15, z: 17.75, yaw: 0, c: '#c8ccd0' },
]
const carPart = (car: (typeof CARS)[number], lx: number, lz: number, y: number, s: V3, c?: string): Item => ({
  p: at(car.x, car.z, car.yaw, lx, lz, y),
  s,
  ry: car.yaw,
  c,
})
const CAR_BODY = CARS.map((c) => carPart(c, 0, 0, 0.58, [1.48, 0.55, 3.4], c.c))
const CAR_ROOF = CARS.map((c) => carPart(c, 0, -0.15, 1.395, [1.3, 0.05, 1.7], c.c))
const CAR_GLASS = CARS.map((c) => carPart(c, 0, -0.15, 1.12, [1.34, 0.5, 1.74]))
const CAR_WHEELS = CARS.flatMap((c) =>
  [[-0.72, 1.05], [0.72, 1.05], [-0.72, -1.05], [0.72, -1.05]].map(([lx, lz]) => carPart(c, lx, lz, 0.25, [0.2, 0.5, 0.55])),
)
const WHEEL_STOPS: Item[] = [
  ...[-3.35, -0.35, 2.15, 4.65].map((x) => ({ p: [x, 0.06, 9.5] as V3, s: [1.4, 0.12, 0.16] as V3, c: '#d8d8d0' })),
  ...[-3.85, -1.35, 1.15, 3.65, 6.15].map((x) => ({ p: [x, 0.06, 19.45] as V3, s: [1.4, 0.12, 0.16] as V3, c: '#d8d8d0' })),
]

/** 足元灯（ボラード）：通路ぞいと駐車場の入口。光は emissive の素材だけ（点光源は使わない）。道路ぞいの高い街灯は置かない */
const BOLLARDS: [number, number][] = [[-7.15, 8.2], [-4.85, 8.2], [-7.15, 11.2], [-4.85, 11.2], [-7.15, 14.2], [-4.85, 14.2], [-7.15, 17.5], [-4.85, 17.5]]
const LAMP_POLES: Item[] = BOLLARDS.map(([x, z]) => ({ p: [x, 0.25, z] as V3, s: [0.14, 0.5, 0.14] as V3, c: '#4a4d52' }))
const LAMP_HEADS: Item[] = [
  ...BOLLARDS.map(([x, z]) => ({ p: [x, 0.52, z] as V3, s: [0.16, 0.06, 0.16] as V3 })),
  // 壁付けの灯り（玄関の両わき）
  ...[-8.3, -3.7].map((x) => ({ p: [x, 2.2, 6.55] as V3, s: [0.2, 0.12, 0.1] as V3 })),
]

/** 自転車置き場：U 字のフープ5つ（x 軸に沿う面）と、止めた自転車2台 */
const RACK_X = 6.9
const HOOPS: Item[] = [9.9, 10.5, 11.1, 11.7, 12.3].map((z) => ({ p: [RACK_X, 0, z], s: [1, 1, 1] }))
const BIKE_Z = [10.2, 11.7]
const BIKE_WHEELS: Item[] = BIKE_Z.flatMap((z) => [-0.4, 0.4].map((dx) => ({ p: [RACK_X + dx, 0.28, z] as V3 })))
const BIKE_FRAME: Item[] = BIKE_Z.flatMap((z, i) => [
  { p: [RACK_X, 0.5, z] as V3, s: [0.85, 0.04, 0.04] as V3, c: ['#ff5042', '#126ca7'][i] },
  { p: [RACK_X - 0.4, 0.62, z] as V3, s: [0.05, 0.04, 0.4] as V3, c: '#333333' }, // ハンドル
  { p: [RACK_X + 0.38, 0.72, z] as V3, s: [0.18, 0.04, 0.1] as V3, c: '#333333' }, // サドル
  { p: [RACK_X + 0.25, 0.6, z] as V3, s: [0.04, 0.24, 0.04] as V3, c: '#888888' },
])

const HILLS: Item[] = [[-40, 55], [-15, 62], [15, 58], [42, 52], [-62, 30], [62, 28]].map(([x, z], i) => ({
  p: [x, -2.5, z] as V3,
  s: [[26, 9, 14], [22, 7, 12], [30, 10, 14], [24, 8, 12], [18, 8, 12], [20, 9, 12]][i] as V3,
  c: ['#afea88', '#9de580', '#b4ee93'][i % 3],
}))
const ROAD_DASHES: Item[] = Array.from({ length: 14 }, (_, i) => ({ p: [-34 + i * 5, 0.012, 24.5] as V3, s: [2.2, 0.01, 0.15] as V3 }))

// ── 建物の外壁（外向きの片面板。内側の壁と同じ位置に逆向きで重なるので、ちらつかない） ──
type Opening = { center: number; width: number; bottom: number; top: number }
function Face({ x, z, ry, length, opening }: { x: number; z: number; ry: number; length: number; opening?: Opening }) {
  const pieces: { x: number; y: number; w: number; h: number }[] = []
  if (!opening) pieces.push({ x: 0, y: WALL_H / 2, w: length, h: WALL_H })
  else {
    const { center, width, bottom, top } = opening
    const l = center - width / 2
    const r = center + width / 2
    pieces.push({ x: (-length / 2 + l) / 2, y: WALL_H / 2, w: l + length / 2, h: WALL_H })
    pieces.push({ x: (r + length / 2) / 2, y: WALL_H / 2, w: length / 2 - r, h: WALL_H })
    if (bottom > 0) pieces.push({ x: center, y: bottom / 2, w: width, h: bottom })
    pieces.push({ x: center, y: (top + WALL_H) / 2, w: width, h: WALL_H - top })
  }
  return (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      {pieces.map((p, i) => (
        <mesh key={i} geometry={PLANE} material={M.ext} position={[p.x, p.y, 0]} scale={[p.w, p.h, 1]} />
      ))}
    </group>
  )
}

function Facade() {
  return (
    <group>
      {/* 待合の南（玄関の開口つき） */}
      <Face x={-6} z={6.5} ry={0} length={6} opening={{ center: 0, width: 1.8, bottom: 0, top: 2.2 }} />
      <Face x={-9} z={2} ry={-Math.PI / 2} length={9} /> {/* 待合の西 */}
      <Face x={-3} z={-2.5} ry={Math.PI} length={12} /> {/* 北 */}
      {/* 診察室の東（窓の開口つき。ExamRoom の WINDOW と同じ） */}
      <Face x={3} z={0} ry={Math.PI / 2} length={5} opening={{ center: -0.2, width: 1.8, bottom: 0.9, top: 2.1 }} />
      <Face x={3} z={3.5} ry={Math.PI / 2} length={2} /> {/* 廊下の東の端 */}
      {/* 仮：スタッフルーム・お手洗い・検査室ができたら消す（廊下の南の壁と、待合の東の壁の z 4.5〜6.5） */}
      <Face x={0} z={4.5} ry={0} length={6} />
      <Face x={-3} z={5.5} ry={Math.PI / 2} length={2} />
    </group>
  )
}

// ── 玄関の庇と看板 ──
function EntranceFront() {
  return (
    <group>
      <mesh geometry={BOX} material={M.canopy} position={[-6, 2.42, 7.15]} scale={[3.4, 0.1, 1.3]} />
      {[-7.6, -4.4].map((x) => (
        <mesh key={x} geometry={BOX} material={M.post} position={[x, 1.2, 7.7]} scale={[0.08, 2.4, 0.08]} />
      ))}
      {/* 庇の裏の灯り（光って見えるだけ） */}
      <mesh geometry={BOX} material={M.lampHead} position={[-6, 2.36, 7.2]} scale={[2.6, 0.02, 0.2]} />
      <Sign text="脳神経内科クリニック（架空）" position={[-6, 2.63, 6.515]} width={2.9} height={0.26} bg="#2f6f55" />
    </group>
  )
}

/** 道ぞいのポール看板（医院名・診療時間・P）と、車いす専用の標識 */
function Signs() {
  return (
    <group>
      {/* ポール看板：出入口の東、道に向ける（表裏） */}
      <mesh geometry={BOX} material={M.post} position={[-4.2, 1.1, 19.3]} scale={[0.12, 2.2, 0.12]} />
      <mesh geometry={BOX} material={M.dark} position={[-4.2, 2.3, 19.3]} scale={[1.5, 1.5, 0.1]} />
      {[0, Math.PI].map((ry) => {
        const sg = ry === 0 ? 1 : -1
        const z = 19.3 + sg * 0.056
        return (
          <group key={ry}>
            <Sign text="脳神経内科" position={[-4.2, 2.8, z]} rotationY={ry} width={1.4} height={0.3} />
            <Sign text="クリニック" position={[-4.2, 2.48, z]} rotationY={ry} width={1.4} height={0.3} />
            <Sign text="診療 9-12 / 15-18" position={[-4.2, 2.1, z]} rotationY={ry} width={1.4} height={0.16} bg="#ffe3ac" fg="#2f4a3c" />
            <Sign text="（架空）　Ｐ" position={[-4.2, 1.82, z]} rotationY={ry} width={1.4} height={0.18} bg="#1f5fa8" />
          </group>
        )
      })}
      {/* 車いす専用の標識 */}
      <mesh geometry={BOX} material={M.post} position={[-3.35, 0.7, 8.8]} scale={[0.05, 1.4, 0.05]} />
      {[0, Math.PI].map((ry) => (
        <Sign key={ry} text="車いす専用" position={[-3.35, 1.3, 8.8 + (ry === 0 ? 1 : -1) * 0.035]} rotationY={ry} width={0.7} height={0.22} bg="#2a63b0" />
      ))}
    </group>
  )
}

export function Outdoors() {
  return (
    <group>
      {/* 空の色と、遠くの丘 */}
      <color attach="background" args={['#9ee4ff']} />
      <Instanced geometry={SPHERE} material={WHITE} items={HILLS} />
      {/* 地面：芝、道、道の中央線 */}
      <Flat x={-3} z={8} w={110} d={110} y={-0.03} material={M.lawn} />
      <Flat x={-3} z={25.5} w={110} d={7} y={0.002} material={M.road} />
      <Flat x={-3} z={21.25} w={110} d={1.5} y={0.002} material={M.curb} />
      <Instanced geometry={BOX} material={M.line} items={ROAD_DASHES} />

      {/* 駐車場・石畳 */}
      <Lot />
      <Paving x0={-6.9} x1={-5.1} z0={6.5} z1={20} />
      <Paving x0={-5.1} x1={8} z0={7.5} z1={9} />
      <Instanced geometry={BOX} material={WHITE} items={WHEEL_STOPS} />
      <Instanced geometry={BOX} material={WHITE} items={CAR_BODY} />
      <Instanced geometry={BOX} material={WHITE} items={CAR_ROOF} />
      <Instanced geometry={BOX} material={M.dark} items={CAR_GLASS} />
      <Instanced geometry={BOX} material={M.dark} items={CAR_WHEELS} />

      {/* 庭 */}
      <Instanced geometry={CYL} material={WHITE} items={TREE_TRUNKS} />
      <Instanced geometry={SPHERE} material={WHITE} items={TREE_CROWNS} />
      <Instanced geometry={SPHERE} material={WHITE} items={SHRUBS} />
      <Instanced geometry={BOX} material={WHITE} items={PLANTERS} />
      <Instanced geometry={SPHERE} material={WHITE} items={PLANTER_TOPS} />
      <Instanced geometry={BOX} material={WHITE} items={HEDGES} />

      {/* 街灯・灯り */}
      <Instanced geometry={BOX} material={WHITE} items={LAMP_POLES} />
      <Instanced geometry={BOX} material={M.lampHead} items={LAMP_HEADS} />

      {/* 自転車置き場 */}
      <Instanced geometry={HOOP} material={M.post} items={HOOPS} />
      <Instanced geometry={WHEEL} material={M.dark} items={BIKE_WHEELS} />
      <Instanced geometry={BOX} material={WHITE} items={BIKE_FRAME} />

      {/* 建物の外観・玄関まわり・看板 */}
      <Facade />
      <EntranceFront />
      <Signs />
    </group>
  )
}
