import { Foliage } from './parts/Foliage'
import { softBox } from './parts/softBox'
/**
 * 診察室の細かい備品（見た目だけ）。医学的な意味は持たせず、部屋らしさのために置く。
 * 位置を変えたら DoctorView の OBSTACLES も合わせる。
 */
import { BoxGeometry, DoubleSide, ExtrudeGeometry, MeshStandardMaterial, Shape, Vector2 } from 'three'
import { RoundedBox } from '@react-three/drei'
import { Instanced, type Item } from './parts/Instanced'
import { DESK } from './layout'

const DESK_TOP = 0.75

/** 同じ大きさの箱・同じ色の材質は使い回す（Box が何十個もあるので、GPU に送る数を減らす） */
const boxMaterials = new Map<string, MeshStandardMaterial>()
function boxMaterial(c: string) {
  let m = boxMaterials.get(c)
  if (!m) boxMaterials.set(c, (m = new MeshStandardMaterial({ color: c })))
  return m
}
/** これより小さい箱は、影を落としても見えないので影の描画から外す（描画回数を減らす） */
const SHADOW_MIN_SIZE = 0.2

/** flat：壁に貼り付いた薄い物。影を落とさない（落とすと、光の向きで床に浮いた四角い影が出る） */
function Box({ p, s, c, flat = false }: { p: [number, number, number]; s: [number, number, number]; c: string; flat?: boolean }) {
  return (
    <mesh
      position={p}
      geometry={softBox(s)}
      material={boxMaterial(c)}
      castShadow={!flat && Math.max(...s) >= SHADOW_MIN_SIZE}
      receiveShadow
    />
  )
}

/** 角の丸い薄い板（壁のプレート用）。xy 面に w × h、厚み d、角の半径 r。原点が中心。同じ形は使い回す */
const plates = new Map<string, ExtrudeGeometry>()
function roundedPlate(w: number, h: number, d: number, r: number) {
  const key = [w, h, d, r].join(',')
  let g = plates.get(key)
  if (!g) {
    const x = w / 2
    const y = h / 2
    const shape = new Shape()
    shape.moveTo(-x + r, -y)
    shape.lineTo(x - r, -y)
    shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
    shape.lineTo(x, y - r)
    shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
    shape.lineTo(-x + r, y)
    shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
    shape.lineTo(-x, -y + r)
    shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
    g = new ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 6 })
    g.translate(0, 0, -d / 2)
    plates.set(key, g)
  }
  return g
}

/** 机の上：書類・（キーボードとマウスは ExamRoom の Desk）ペン立て・電話 */
function DeskItems() {
  // 机のローカル座標：+z が使う側（東）、x が北向き
  return (
    <group position={[DESK.x, DESK_TOP, DESK.z]} rotation={[0, DESK.yaw, 0]}>
      {/* 書類（南の端）：浅い書類トレー（A4 が入る大きさ）と、少しずつずれた紙。厚い板に見えないよう、紙は薄く、上の1枚に文字の行を描く */}
      <group position={[-0.68, 0, 0.15]}>
        <Box p={[0, 0.004, 0]} s={[0.25, 0.008, 0.33]} c="#3c4148" />
        {/* トレーの縁（左右・手前・奥） */}
        <Box p={[0.121, 0.018, 0]} s={[0.008, 0.028, 0.33]} c="#3c4148" />
        <Box p={[-0.121, 0.018, 0]} s={[0.008, 0.028, 0.33]} c="#3c4148" />
        <Box p={[0, 0.018, 0.161]} s={[0.25, 0.028, 0.008]} c="#3c4148" />
        <Box p={[0, 0.018, -0.161]} s={[0.25, 0.028, 0.008]} c="#3c4148" />
        {/* 縁の上の丸み（細い丸棒。外形は元の縁の内側） */}
        {[-0.121, 0.121].map((x) => (
          <mesh key={x} position={[x, 0.0315, 0]} rotation={[Math.PI / 2, 0, 0]} material={boxMaterial('#3c4148')}>
            <capsuleGeometry args={[0.004, 0.314, 4, 10]} />
          </mesh>
        ))}
        {[-0.161, 0.161].map((z) => (
          <mesh key={z} position={[0, 0.0315, z]} rotation={[0, 0, Math.PI / 2]} material={boxMaterial('#3c4148')}>
            <capsuleGeometry args={[0.004, 0.234, 4, 10]} />
          </mesh>
        ))}
        {[0, 1, 2].map((i) => (
          <group key={i} position={[0.004 * (i - 1), 0.011 + i * 0.003, 0.003 * i]} rotation={[0, (i - 1) * 0.04, 0]}>
            <Box p={[0, 0, 0]} s={[0.21, 0.003, 0.297]} c={i === 2 ? '#fbfaf5' : '#ece8dc'} />
          </group>
        ))}
        {/* 紙の上の端をはさむ金具 */}
        <Box p={[0.004, 0.024, -0.135]} s={[0.09, 0.012, 0.03]} c="#c0c4c8" />
        <Box p={[0.004, 0.033, -0.14]} s={[0.04, 0.008, 0.012]} c="#c0c4c8" />
        {/* 上の紙の文字の行（上の紙と同じだけ回す） */}
        <group position={[0.004, 0.0188, 0.006]} rotation={[0, 0.04, 0]}>
          {Array.from({ length: 8 }, (_, i) => (
            <Box key={i} p={[i % 3 === 2 ? -0.03 : 0, 0, -0.11 + i * 0.03]} s={[i % 3 === 2 ? 0.1 : 0.16, 0.0005, 0.006]} c="#9aa0a6" />
          ))}
        </group>
      </group>
      {/* ペン立て */}
      <mesh position={[0.3, 0.05, 0.2]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.1, 20]} />
        <meshStandardMaterial color="#5a6b7a" />
      </mesh>
      {/* 縁の輪と、鉛筆（先がとがっている） */}
      <mesh position={[0.3, 0.1, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.035, 0.004, 8, 24]} />
        <meshStandardMaterial color="#5a6b7a" />
      </mesh>
      <Box p={[0.3, 0.122, 0.213]} s={[0.008, 0.07, 0.008]} c="#ffbb39" />
      <mesh position={[0.3, 0.163, 0.213]} material={boxMaterial('#e8c9a0')}>
        <coneGeometry args={[0.005, 0.012, 12]} />
      </mesh>
      {[-0.012, 0.012].map((x) => (
        <Box key={x} p={[0.3 + x, 0.13, 0.2]} s={[0.008, 0.08, 0.008]} c={x > 0 ? '#c33' : '#24c'} />
      ))}
      {/* 手指消毒液（モニターの裏に隠れないよう、机の左奥の角に置く。上にポンプの頭） */}
      <group position={[-0.88, 0, -0.22]}>
        <mesh position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.14, 20]} />
          <meshStandardMaterial color="#42bcf1" />
        </mesh>
        <Box p={[0, 0.15, 0]} s={[0.02, 0.025, 0.02]} c="#f2f2f2" />
        <Box p={[0, 0.165, 0.018]} s={[0.012, 0.01, 0.04]} c="#f2f2f2" />
      </group>
      {/* 電話 */}
      <Box p={[0.44, 0.03, 0.24]} s={[0.16, 0.06, 0.12]} c="#d8d8d8" />
    </group>
  )
}

const FAUCET = new MeshStandardMaterial({ color: '#99cde1', metalness: 0.35, roughness: 0.3 })

/** 手洗いの流し（奥の壁ぎわ） */
function Sink() {
  return (
    <group position={[1.6, 0, -2.25]}>
      <Box p={[0, 0.42, -0.02]} s={[0.7, 0.84, 0.41]} c="#fff9ed" />
      {[-1, 1].map(side => (
        <group key={side}>
          <Box p={[side * 0.172, 0.43, 0.193]} s={[0.337, 0.75, 0.024]} c="#fff9ed" />
          <Box p={[side * 0.048, 0.65, 0.213]} s={[0.018, 0.14, 0.024]} c="#99cde1" />
        </group>
      ))}
      <Box p={[0, 0.85, 0.02]} s={[0.5, 0.04, 0.32]} c="#cfd8dc" />
      {/* 洗面ボウル（丸い鉢）：ふち・内側・排水口 */}
      <mesh position={[0, 0.955, 0.03]} scale={[0.2, 0.085, 0.125]} castShadow receiveShadow>
        <sphereGeometry args={[1, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#cfd8dc" side={DoubleSide} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.955, 0.03]} rotation={[Math.PI / 2, 0, 0]} scale={[0.2, 0.125, 0.16]}>
        <torusGeometry args={[1, 0.05, 10, 32]} />
        <meshStandardMaterial color="#cfd8dc" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.8775, 0.03]}>
        <cylinderGeometry args={[0.018, 0.018, 0.006, 16]} />
        <meshStandardMaterial color="#7d8a90" metalness={0.4} roughness={0.35} />
      </mesh>
      {/* 蛇口：台座・立ち上がり・弓なりの吐水口・レバー */}
      <mesh position={[0, 0.885, -0.15]} material={FAUCET}>
        <cylinderGeometry args={[0.02, 0.026, 0.03, 20]} />
      </mesh>
      <mesh position={[0, 0.975, -0.15]} material={FAUCET} castShadow>
        <cylinderGeometry args={[0.013, 0.013, 0.21, 16]} />
      </mesh>
      <mesh position={[0, 1.08, -0.09]} rotation={[0, Math.PI / 2, 0]} material={FAUCET}>
        <torusGeometry args={[0.06, 0.013, 10, 16, Math.PI]} />
      </mesh>
      <mesh position={[0, 1.062, -0.03]} material={FAUCET}>
        <cylinderGeometry args={[0.013, 0.015, 0.036, 16]} />
      </mesh>
      <mesh position={[0.04, 0.905, -0.15]} rotation={[0, 0, Math.PI / 2 - 0.25]} material={FAUCET}>
        <capsuleGeometry args={[0.007, 0.05, 4, 10]} />
      </mesh>
      {/* 鏡・ペーパータオル・消毒液 */}
      <Box p={[0, 1.55, -0.21]} s={[0.5, 0.6, 0.02]} c="#cfe3ec" />
      <Box p={[0.45, 1.3, -0.18]} s={[0.22, 0.3, 0.1]} c="#fff9ed" />
      <mesh position={[-0.28, 0.95, 0.02]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.16, 20]} />
        <meshStandardMaterial color="#42bcf1" />
      </mesh>
    </group>
  )
}

/** 書類棚（西の壁ぎわ、机の北隣。背板を壁に付け、棚は東の部屋側を向く。机と一続きの造り付けに見せる） */
const BOOK_H = [0.3, 0.27, 0.29, 0.25, 0.3, 0.26, 0.28]
const BOOK_T = [0.07, 0.06, 0.075, 0.065, 0.07, 0.08, 0.06]

function Shelf() {
  const files = ['#126ca7', '#ffbb39', '#48bd80', '#ff5042', '#7a6ab0', '#126ca7', '#ffbb39']
  return (
    <group position={[-2.975, 0, -2.0]} rotation={[0, Math.PI / 2, 0]} scale={[0.96, 1, 1]}>
      <Box p={[0, 0.9, 0]} s={[1.0, 1.8, 0.04]} c="#9a7a5a" />
      {[0.05, 0.6, 1.15, 1.7].map((y) => (
        <Box key={y} p={[0, y, 0.16]} s={[1.0, 0.03, 0.32]} c="#efa649" />
      ))}
      {[-0.48, 0.48].map((x) => (
        <Box key={x} p={[x, 0.9, 0.16]} s={[0.03, 1.8, 0.32]} c="#efa649" />
      ))}
      {/* ファイルの背表紙 */}
      {[0.6, 1.15].flatMap((y) =>
        files.map((c, i) => {
          // 段ごとに並びをずらして、高さと厚みを少しずつ変える（決まった値。底は棚板にそろえる）
          const k = (i + (y > 1 ? 3 : 0)) % 7
          const bh = BOOK_H[k]
          const bt = BOOK_T[k]
          const x = -0.36 + i * 0.1
          return (
            <group key={`${y}-${i}`}>
              <Box p={[x, y + 0.02 + bh / 2, 0.16]} s={[bt, bh, 0.24]} c={c} />
              {k % 2 === 0 && <Box p={[x, y + 0.02 + bh * 0.72, 0.279]} s={[bt * 0.55, 0.03, 0.006]} c="#fbf8f0" />}
            </group>
          )
        }),
      )}
      {/* 上の段の端：隣にもたれた1冊 */}
      <group position={[0.37, 1.15 + 0.028, 0.16]} rotation={[0, 0, 0.25]}>
        <mesh position={[0, 0.13, 0]} geometry={softBox([0.06, 0.26, 0.24])} material={boxMaterial('#48bd80')} castShadow receiveShadow />
      </group>
      {/* 棚板の前の縁（少し明るい色） */}
      {[0.05, 0.6, 1.15, 1.7].map((y) => (
        <Box key={`trim-${y}`} p={[0, y, 0.316]} s={[0.93, 0.034, 0.012]} c="#f7c27a" />
      ))}
      {/* 下の段：箱 */}
      <Box p={[-0.2, 0.2, 0.16]} s={[0.4, 0.26, 0.28]} c="#c8b89a" />
      <Box p={[0.25, 0.2, 0.16]} s={[0.35, 0.26, 0.28]} c="#ffd391" />
    </group>
  )
}

/** 掛け時計の目盛り（12か所。3・6・9・12 は太く）。文字盤を y 軸が手前を向く向きに寝かせて、まとめて1回で描く */
const UNIT_BOX = new BoxGeometry(1, 1, 1)
const CLOCK_TICKS: Item[] = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2
  const big = i % 3 === 0
  return {
    p: [Math.sin(a) * 0.13, 0.018, -Math.cos(a) * 0.13],
    s: [big ? 0.012 : 0.006, 0.004, big ? 0.03 : 0.018],
    ry: Math.PI - a,
  }
})

/** 掛け時計（奥の壁） */
function WallClock() {
  return (
    <group position={[-1.2, 2.15, -2.48]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.03, 32]} />
        <meshStandardMaterial color="#fafafa" />
      </mesh>
      {/* 縁：厚みのある枠（壁から手前へ）と、前の丸いふち */}
      <mesh position={[0, 0, 0.005]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.174, 0.174, 0.04, 32, 1, true]} />
        <meshStandardMaterial color="#5a5f66" side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.025]}>
        <torusGeometry args={[0.165, 0.012, 10, 32]} />
        <meshStandardMaterial color="#5a5f66" />
      </mesh>
      {/* 時の目盛り */}
      <group rotation={[Math.PI / 2, 0, 0]}>
        <Instanced geometry={UNIT_BOX} material={boxMaterial('#333')} items={CLOCK_TICKS} />
      </group>
      {/* 針（10時10分ごろ）と中心 */}
      <mesh position={[-0.03, 0.018, 0.022]} rotation={[0, 0, 1.05]}>
        <boxGeometry args={[0.012, 0.075, 0.004]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0.045, 0.026, 0.024]} rotation={[0, 0, -1.05]}>
        <boxGeometry args={[0.008, 0.105, 0.004]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      {/* 秒針（止まったまま） */}
      <mesh position={[0, -0.04, 0.027]}>
        <boxGeometry args={[0.003, 0.13, 0.002]} />
        <meshStandardMaterial color="#d9483b" />
      </mesh>
      <mesh position={[0, 0, 0.026]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.008, 20]} />
        <meshStandardMaterial color="#222" />
      </mesh>
    </group>
  )
}

/** ベッドの仕切りカーテン（寄せてある） */
function Curtain() {
  return (
    <group position={[1.9, 0, -1.55]}>
      <Box p={[0, 2.2, 0.4]} s={[0.03, 0.03, 1.6]} c="#aaa" />
      {/* 寄せたカーテン：縦のひだ（丸い柱を前後に少しずらして重ねる）。すそは少し明るい色。外形は元の板4枚と同じ */}
      {Array.from({ length: 7 }, (_, i) => {
        const x = i % 2 ? 0.012 : -0.012
        const z = -0.32 + i * (0.34 / 6)
        return (
          <group key={i} position={[x, 0, z]} scale={[0.7, 1, 1]}>
            <mesh position={[0, 1.25, 0]} material={boxMaterial('#75e3d3')} castShadow receiveShadow>
              <cylinderGeometry args={[0.036, 0.04, 1.85, 16]} />
            </mesh>
            <mesh position={[0, 0.355, 0]} material={boxMaterial('#a9efe5')}>
              <cylinderGeometry args={[0.0405, 0.0405, 0.06, 16]} />
            </mesh>
            {/* レールに掛ける輪（ひだ1つおき） */}
            {i % 2 === 0 && (
              <mesh position={[-x / 0.7, 2.2, 0]} material={boxMaterial('#8a8f94')}>
                <torusGeometry args={[0.024, 0.005, 8, 20]} />
              </mesh>
            )}
          </group>
        )
      })}
    </group>
  )
}

/** ごみ箱の断面（底の半径 0.11 → 口の半径 0.13、高さ 0.34 は元のまま） */
const BIN_PROFILE = [
  [0.001, 0], [0.096, 0], [0.104, 0.003], [0.109, 0.01], [0.111, 0.02], [0.13, 0.332],
].map(([x, y]) => new Vector2(x, y))

/** 小物：ごみ箱・観葉植物・ワゴン・ポスター枠 */
function Smalls() {
  return (
    <group>
      {/* ごみ箱：底の角が丸く、上へ少し広がる胴・口のふち・中の袋 */}
      <group position={[1.05, 0, -2.36]}>
        <mesh castShadow>
          <latheGeometry args={[BIN_PROFILE, 32]} />
          <meshStandardMaterial color="#579cc7" side={DoubleSide} />
        </mesh>
        <mesh position={[0, 0.332, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.122, 0.008, 10, 32]} />
          <meshStandardMaterial color="#579cc7" />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.121, 0.121, 0.004, 32]} />
          <meshStandardMaterial color="#e9eef1" roughness={0.9} />
        </mesh>
      </group>
      {/* 観葉植物（手前の右の角） */}
      <group position={[2.65, 0, 2.15]}>
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.14, 0.34, 32]} />
          <meshStandardMaterial color="#e48a33" />
        </mesh>
        <Foliage radius={0.18} green="#48bd80" />
      </group>
      {/* 備品ワゴン（奥の壁、流しの隣） */}
      <group position={[0.6, 0, -2.28]}>
        {[0.25, 0.6, 0.9].map((y) => (
          <group key={y} position={[0, y, 0]}>
            <Box p={[0, 0, 0]} s={[0.5, 0.03, 0.4]} c="#e0e4e8" />
            {[-1, 1].map(side => (
              <group key={side}>
                <Box p={[0, 0.024, side * 0.19]} s={[0.48, 0.032, 0.015]} c="#e0e4e8" />
                <Box p={[side * 0.24, 0.024, 0]} s={[0.015, 0.032, 0.38]} c="#e0e4e8" />
                {/* ふちの上の丸い縁 */}
                <mesh position={[0, 0.041, side * 0.19]} rotation={[0, 0, Math.PI / 2]} material={boxMaterial('#e0e4e8')}>
                  <capsuleGeometry args={[0.009, 0.46, 4, 12]} />
                </mesh>
                <mesh position={[side * 0.24, 0.041, 0]} rotation={[Math.PI / 2, 0, 0]} material={boxMaterial('#e0e4e8')}>
                  <capsuleGeometry args={[0.009, 0.36, 4, 12]} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
        {[-0.23, 0.23].flatMap((x) =>
          [-0.18, 0.18].map((z) => (
            <group key={`${x}-${z}`} position={[x, 0, z]}>
              <mesh position={[0, 0.49, 0]} material={boxMaterial('#9aa')}>
                <cylinderGeometry args={[0.015, 0.015, 0.88, 16]} />
              </mesh>
              <group position={[0, 0.036, -Math.sign(z) * 0.019]} rotation={[0, 0, Math.PI / 2]}>
                <mesh material={boxMaterial('#3c4148')}>
                  <cylinderGeometry args={[0.036, 0.036, 0.025, 20]} />
                </mesh>
                <mesh material={boxMaterial('#9aa')}>
                  <cylinderGeometry args={[0.017, 0.017, 0.032, 16]} />
                </mesh>
              </group>
            </group>
          )),
        )}
        {/* 上段：浅いトレーに載せた、やわらかいクッション（腕枕） */}
        <Box p={[-0.1, 0.922, 0]} s={[0.21, 0.014, 0.16]} c="#c9d3da" />
        <RoundedBox args={[0.18, 0.078, 0.13]} radius={0.038} smoothness={5} position={[-0.1, 0.966, 0]} material={boxMaterial('#369edb')} castShadow />
        <Box p={[0.12, 0.65, 0.05]} s={[0.2, 0.07, 0.2]} c="#fff9ed" />
      </group>
      {/* 壁の掲示（文字は入れない）。壁の色に溶けないよう、青い縁を付ける */}
      <Box p={[2.0, 1.55, 2.488]} s={[0.66, 0.86, 0.01]} c="#126ca7" flat />
      <Box p={[2.0, 1.55, 2.48]} s={[0.6, 0.8, 0.02]} c="#fbf8f0" flat />
      {/* 縁に厚みを付ける（紙より少し手前に出る） */}
      {[-0.415, 0.415].map((y) => (
        <Box key={y} p={[2.0, 1.55 + y, 2.474]} s={[0.66, 0.03, 0.016]} c="#126ca7" flat />
      ))}
      {[-0.315, 0.315].map((x) => (
        <Box key={x} p={[2.0 + x, 1.55, 2.474]} s={[0.03, 0.86, 0.016]} c="#126ca7" flat />
      ))}
      {/* 縁の丸い断面：四辺に丸棒、角に球（手前へ厚みが出る） */}
      {[-0.415, 0.415].map((y) => (
        <mesh key={y} position={[2.0, 1.55 + y, 2.468]} rotation={[0, 0, Math.PI / 2]} material={boxMaterial('#126ca7')}>
          <cylinderGeometry args={[0.016, 0.016, 0.63, 16]} />
        </mesh>
      ))}
      {[-0.315, 0.315].map((x) => (
        <mesh key={x} position={[2.0 + x, 1.55, 2.468]} material={boxMaterial('#126ca7')}>
          <cylinderGeometry args={[0.016, 0.016, 0.83, 16]} />
        </mesh>
      ))}
      {[-0.315, 0.315].flatMap((x) =>
        [-0.415, 0.415].map((y) => (
          <mesh key={`${x},${y}`} position={[2.0 + x, 1.55 + y, 2.468]} material={boxMaterial('#126ca7')}>
            <sphereGeometry args={[0.016, 16, 12]} />
          </mesh>
        )),
      )}
      {/* 貼った紙：少し厚みを付け、1枚ずつマグネットで留める */}
      <mesh position={[2.0, 1.83, 2.467]} geometry={roundedPlate(0.5, 0.1, 0.007, 0.008)} material={boxMaterial('#6fa0c0')} />
      <mesh position={[1.88, 1.55, 2.467]} geometry={roundedPlate(0.22, 0.3, 0.007, 0.008)} material={boxMaterial('#cfe0d6')} />
      {[1.6, 1.53, 1.46].map((y) => (
        <mesh key={y} position={[2.13, y, 2.467]} geometry={roundedPlate(0.2, 0.03, 0.007, 0.006)} material={boxMaterial('#b9c2c8')} />
      ))}
      {(
        [
          [1.79, 1.83, '#e9b949'],
          [2.21, 1.83, '#e9b949'],
          [1.88, 1.675, '#e2574c'],
          [2.245, 1.6, '#48bd80'],
          [2.245, 1.53, '#48bd80'],
          [2.245, 1.46, '#48bd80'],
        ] as const
      ).map(([x, y, c]) => (
        <mesh key={`${x},${y}`} position={[x, y, 2.461]} scale={[1, 1, 0.6]} material={boxMaterial(c)}>
          <sphereGeometry args={[0.009, 12, 8]} />
        </mesh>
      ))}
      {/* ドアの壁（医師が座って正面に見る壁）：照明のスイッチ・手の消毒液・風景の額 */}
      {/* スイッチ：角の丸いプレートと、角の丸いボタン */}
      <mesh position={[-0.98, 1.2, 2.49]} geometry={roundedPlate(0.08, 0.12, 0.012, 0.014)} material={boxMaterial('#f4f4f0')} receiveShadow />
      <mesh position={[-0.98, 1.2, 2.482]} geometry={roundedPlate(0.03, 0.05, 0.008, 0.007)} material={boxMaterial('#dcdcd6')} />
      <group position={[-0.72, 1.05, 2.45]}>
        <Box p={[0, 0, 0]} s={[0.11, 0.22, 0.08]} c="#f7f7f5" flat />
        <Box p={[0, 0.03, -0.041]} s={[0.07, 0.07, 0.004]} c="#4a90c8" />
        <Box p={[0, -0.12, -0.02]} s={[0.04, 0.02, 0.04]} c="#80c0dc" />
        {/* 押すレバー */}
        <Box p={[0, -0.075, -0.044]} s={[0.07, 0.035, 0.012]} c="#dcdcd6" />
      </group>
      <group position={[-0.15, 1.5, 2.485]}>
        <Box p={[0, 0, 0]} s={[0.56, 0.42, 0.025]} c="#8a6a48" flat />
        {/* 額縁の丸い断面：四辺に丸棒、角に球 */}
        {[-0.194, 0.194].map((y) => (
          <mesh key={y} position={[0, y, -0.012]} rotation={[0, 0, Math.PI / 2]} material={boxMaterial('#8a6a48')}>
            <cylinderGeometry args={[0.016, 0.016, 0.528, 16]} />
          </mesh>
        ))}
        {[-0.264, 0.264].map((x) => (
          <mesh key={x} position={[x, 0, -0.012]} material={boxMaterial('#8a6a48')}>
            <cylinderGeometry args={[0.016, 0.016, 0.388, 16]} />
          </mesh>
        ))}
        {[-0.264, 0.264].flatMap((x) =>
          [-0.194, 0.194].map((y) => (
            <mesh key={`${x},${y}`} position={[x, y, -0.012]} material={boxMaterial('#8a6a48')}>
              <sphereGeometry args={[0.016, 16, 12]} />
            </mesh>
          )),
        )}
        <Box p={[0, 0.06, -0.014]} s={[0.48, 0.2, 0.004]} c="#a9cbe0" />
        <Box p={[0, -0.1, -0.014]} s={[0.48, 0.14, 0.004]} c="#48bd80" />
        <Box p={[0.1, -0.02, -0.016]} s={[0.16, 0.06, 0.004]} c="#7f8fa4" />
      </group>
    </group>
  )
}

export function Furnishings() {
  return (
    <group>
      <DeskItems />
      <Sink />
      <Shelf />
      <WallClock />
      <Curtain />
      <Smalls />
    </group>
  )
}
