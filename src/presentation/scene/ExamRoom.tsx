import { softBox } from './parts/softBox'
import { Instanced, type Item } from './parts/Instanced'
import { RoundedBox } from '@react-three/drei'
import { MeshBasicMaterial, MeshStandardMaterial, Vector2 } from 'three'
import { DESK, EMR_MONITORS } from './layout'
import { DOCTOR_SEAT } from './doctorState'
import { PATIENT_SEAT } from './patientFlow'
import { SCREEN_PX } from './pcLayout'

/** 診察室：床・4面の壁・天井・窓・ドア・机・椅子（医師用と患者用）。すべて箱と板で組んだ仮の形。 */

const ROOM_W = 6
const ROOM_D = 5
export const WALL_H = 2.8

function Floor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[ROOM_W, ROOM_D]} />
      <meshStandardMaterial color="#ffdfaa" />
    </mesh>
  )
}

export type Opening = { center: number; width: number; bottom: number; top: number }

/**
 * 内側だけに面を向けた壁。外側からは透けるので、「全体を見る」の視点でも中が見える。
 * 開口部（窓・ドア）があれば、その周りを4枚に分けて貼る。
 */
export function Wall({
  length,
  position,
  rotationY,
  color = '#fff9ed',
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
    if (top < WALL_H - 0.001) pieces.push({ x: center, y: (top + WALL_H) / 2, w: width, h: WALL_H - top })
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
        <meshStandardMaterial color="#82bed6" />
      </mesh>
    </group>
  )
}

/** 窓：右の壁（x = +3）。外に空と海を置く */
const WINDOW: Opening = { center: 0.2, width: 1.8, bottom: 0.9, top: 2.1 }
function Window() {
  const frame = '#fff9ed'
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
        <mesh key={`h${i}`} position={[x - 0.03, yy, z + dz]} geometry={softBox([0.08, t, w])}>
          <meshStandardMaterial color={frame} />
        </mesh>
      ))}
      {[-WINDOW.width / 2, 0, WINDOW.width / 2].map((dz, i) => (
        <mesh key={`v${i}`} position={[x - 0.03, y, z + dz]} geometry={softBox([0.08, h, 0.05])}>
          <meshStandardMaterial color={frame} />
        </mesh>
      ))}
      {/* 枠の内側の見切り（部屋の側へ約1cm出す）と、ガラスの斜めのつや（ごく薄い） */}
      {[WINDOW.top, WINDOW.bottom].map((yy) => (
        <mesh key={`hs${yy}`} position={[x - 0.07, yy, z]} geometry={softBox([0.02, 0.036, WINDOW.width + 0.05])}>
          <meshStandardMaterial color={frame} />
        </mesh>
      ))}
      {[-WINDOW.width / 2, 0, WINDOW.width / 2].map((dz) => (
        <mesh key={`vs${dz}`} position={[x - 0.07, y, z + dz]} geometry={softBox([0.02, h, 0.03])}>
          <meshStandardMaterial color={frame} />
        </mesh>
      ))}
      {[-WINDOW.width / 4, WINDOW.width / 4].map((dz) => (
        <mesh key={`sh${dz}`} position={[x - 0.02, y, z + dz]} rotation={[0.6, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.12, 1.25]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      ))}
      {/* 窓台 */}
      <mesh position={[x - 0.1, WINDOW.bottom - 0.03, z]} receiveShadow geometry={softBox([0.2, 0.04, WINDOW.width + 0.2])}>
        <meshStandardMaterial color={frame} />
      </mesh>
      {/* 外の景色：空と海 */}
      <mesh position={[x + 1.5, 2.2, z]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[8, 3]} />
        <meshBasicMaterial color="#9ee4ff" />
      </mesh>
      <mesh position={[x + 1.49, 0.6, z]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[8, 1.4]} />
        <meshBasicMaterial color="#39c9e7" />
      </mesh>
      {/* 窓から入る光 */}
      <pointLight position={[x - 0.5, y, z]} intensity={1.5} distance={4} color="#fff6e0" />
    </group>
  )
}

/** ドアの開口部：手前の壁（z = +2.5）の左寄り。ドア本体は Hallway.tsx（開け閉めできる）。部屋の内側から見たとき x は反転する */
const DOOR_X = -1.6
export const DOOR: Opening = { center: -DOOR_X, width: 0.9, bottom: 0, top: 2.05 }

const LIGHT_FRAME_MAT = new MeshStandardMaterial({ color: '#d9dcdf' })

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
      {/* 照明パネルの枠（薄い灰色・角丸） */}
      {[-1.2, 1.2].flatMap((x) => [
        ...[-0.26, 0.26].map((dz) => (
          <mesh key={`${x}z${dz}`} position={[x, WALL_H - 0.012, dz]} geometry={softBox([1.26, 0.024, 0.03])} material={LIGHT_FRAME_MAT} />
        )),
        ...[-0.615, 0.615].map((dx) => (
          <mesh key={`${x}x${dx}`} position={[x + dx, WALL_H - 0.012, 0]} geometry={softBox([0.03, 0.024, 0.55])} material={LIGHT_FRAME_MAT} />
        )),
      ])}
    </group>
  )
}

function Walls() {
  return (
    <group>
      <Wall length={ROOM_W} position={[0, 0, -ROOM_D / 2]} rotationY={0} />
      <Wall length={ROOM_W} position={[0, 0, ROOM_D / 2]} rotationY={Math.PI} opening={DOOR} />
      <Wall length={ROOM_D} position={[-ROOM_W / 2, 0, 0]} rotationY={Math.PI / 2} color="#fffcef" />
      <Wall length={ROOM_D} position={[ROOM_W / 2, 0, 0]} rotationY={-Math.PI / 2} color="#fffcef" opening={WINDOW} />
      <Window />
      <Ceiling />
    </group>
  )
}

/** 画面の発光（電源の入った液晶）。同じ材質を使い回す */
const SCREEN_MAT = new MeshStandardMaterial({ color: '#0b1e3d', emissive: '#1d4f9a', emissiveIntensity: 0.9 })
const SCREEN_PANE = new MeshBasicMaterial({ color: '#7fb0e8' })
const BLACK_MAT = new MeshStandardMaterial({ color: '#222222' })
const DARK_MAT = new MeshStandardMaterial({ color: '#2a2a2a' })
const FRAME_MAT = new MeshStandardMaterial({ color: '#444', roughness: 0.6 })
const CHROME_MAT = new MeshStandardMaterial({ color: '#d3d8dd', metalness: 0.55, roughness: 0.28 })
const BED_LEG_MAT = new MeshStandardMaterial({ color: '#479ccb', metalness: 0.05, roughness: 0.5 })

function B({ p, s, m, r }: { p: [number, number, number]; s: [number, number, number]; m: MeshStandardMaterial; r?: [number, number, number] }) {
  return <mesh position={p} rotation={r} geometry={softBox(s)} material={m} />
}

/** 電子カルテのモニター（院内の閉じた回線の端末用）。画面は +z 向き。幅 w・高さ h は layout.ts の EMR_MONITORS と同じ */
function Monitor({ x, z, yaw, w, h, y }: { x: number; z: number; yaw: number; w: number; h: number; y: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      {/* 枠（少し太めで角を丸く）と、裏のふくらみ */}
      <B p={[0, y, 0]} s={[w + 0.034, h + 0.034, 0.03]} m={BLACK_MAT} />
      <mesh position={[0, y, -0.02]} scale={[w * 0.44, h * 0.42, 0.032]} material={BLACK_MAT}>
        <sphereGeometry args={[1, 32, 16]} />
      </mesh>
      <mesh position={[0, y, 0.0165]} material={SCREEN_MAT}>
        <planeGeometry args={[w - 0.02, ((w - 0.02) * SCREEN_PX.h) / SCREEN_PX.w]} />
      </mesh>
      {/* 画面の中の窓（中身は読めない模様だけ） */}
      <mesh position={[-w * 0.18, y + 0.02, 0.018]} material={SCREEN_PANE}>
        <planeGeometry args={[w * 0.5, h * 0.55]} />
      </mesh>
      <mesh position={[w * 0.28, y + 0.02, 0.018]} material={SCREEN_PANE}>
        <planeGeometry args={[w * 0.25, h * 0.55]} />
      </mesh>
      {/* スタンド */}
      <B p={[0, y - h / 2 - 0.04, -0.02]} s={[0.05, 0.08, 0.04]} m={DARK_MAT} />
      <B p={[0, 0.0 + 0.01 + (y - h / 2 - 0.08), -0.01]} s={[0.2, 0.012, 0.14]} m={DARK_MAT} />
    </group>
  )
}

/** キーボードのキー：黒い土台の上に、明るい灰色のキーを少しだけ浮かせて並べる（土台の中心が原点） */
const KEY_MAT = new MeshStandardMaterial({ color: '#c9ccd1', roughness: 0.7 })
const KEY_GEO = softBox([0.024, 0.006, 0.022])
const KEYS: Item[] = (() => {
  const items: Item[] = []
  const cols = 13
  const px = 0.029
  const pz = 0.028
  for (let row = 0; row < 4; row++) {
    const z = (row - 1.5) * pz
    for (let c = 0; c < cols; c++) {
      // いちばん手前の列は、中央をスペースキー1つにまとめる
      if (row === 3 && c >= 4 && c <= 8) continue
      items.push({ p: [(c - (cols - 1) / 2) * px, 0.012, z] })
    }
  }
  items.push({ p: [0, 0.012, 1.5 * pz], s: [5.85, 1, 1] })
  return items
})()

const PRINTER_MAT = new MeshStandardMaterial({ color: '#d9d9d6' })
const PRINTER_SEAM_MAT = new MeshStandardMaterial({ color: '#bcbcb8' })
const PRINTER_BTN_MAT = new MeshStandardMaterial({ color: '#48bd80' })
const PAPER_MAT = new MeshStandardMaterial({ color: '#f6f4ee' })

/** 机：西の壁ぎわ。ローカルの +z が使う側（東）、ローカルの x が北向き（世界の -z）。モニターは世界の座標で置く */
function Desk() {
  const legH = 0.7
  const top = legH + 0.05
  const legs: [number, number][] = [
    [-0.95, -0.35],
    [0.95, -0.35],
    [-0.95, 0.35],
    [0.95, 0.35],
  ]
  // 机の天板（0.75）からの高さ。画面の中心は layout.ts の EMR_MONITORS.y（世界の高さ）と合わせる
  const sy = EMR_MONITORS.main.y - top
  const m = EMR_MONITORS
  return (
    <group>
      <group position={[DESK.x, 0, DESK.z]} rotation={[0, DESK.yaw, 0]}>
        <mesh position={[0, legH + 0.025, 0]} receiveShadow geometry={softBox([2.0, 0.05, 0.8])}>
          <meshStandardMaterial color="#e48a33" />
        </mesh>
        {/* 脚：下へ細くなる丸い金属の脚と、床に当たる小さな足 */}
        {legs.map(([x, z]) => (
          <group key={`${x}-${z}`} position={[x, 0, z]}>
            <mesh position={[0, 0.015 + (legH - 0.015) / 2, 0]} material={DARK_MAT} castShadow>
              <cylinderGeometry args={[0.027, 0.018, legH - 0.015, 20]} />
            </mesh>
            <mesh position={[0, 0.009, 0]} material={FRAME_MAT}>
              <cylinderGeometry args={[0.022, 0.025, 0.018, 20]} />
            </mesh>
          </group>
        ))}
        {/* 天板の下の幕板（脚をつなぐ細い帯） */}
        {[-0.35, 0.35].map((z) => (
          <B key={z} p={[0, legH - 0.03, z]} s={[1.88, 0.05, 0.018]} m={DARK_MAT} />
        ))}
        {[-0.95, 0.95].map((x) => (
          <B key={x} p={[x, legH - 0.03, 0]} s={[0.018, 0.05, 0.68]} m={DARK_MAT} />
        ))}
        <group position={[0, top, 0]}>
          {/* キーボードとマウス（メインの画面の手前。マウスは医師の右手側 = 北） */}
          <B p={[-0.3, 0.01, 0.15]} s={[0.4, 0.02, 0.13]} m={DARK_MAT} />
          <group position={[-0.3, 0.01, 0.15]}>
            <Instanced geometry={KEY_GEO} material={KEY_MAT} items={KEYS} />
          </group>
          {/* マウス：丸い背中（半分のだ円体）と、前寄りのホイール */}
          <mesh position={[0, 0, 0.17]} scale={[0.03, 0.027, 0.05]} material={DARK_MAT}>
            <sphereGeometry args={[1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh position={[0, 0.0225, 0.146]} rotation={[0, 0, Math.PI / 2]} material={CHROME_MAT}>
            <cylinderGeometry args={[0.005, 0.005, 0.006, 12]} />
          </mesh>
          {/* 事務用プリンタ（机の北の端＝医師の作業場所から遠い側）。本体・給紙トレイ・排紙口の紙 */}
          <B p={[0.78, 0.1, -0.08]} s={[0.42, 0.2, 0.34]} m={PRINTER_MAT} />
          <B p={[0.78, 0.205, -0.08]} s={[0.36, 0.012, 0.26]} m={DARK_MAT} />
          <B p={[0.78, 0.04, 0.14]} s={[0.34, 0.02, 0.1]} m={PRINTER_MAT} />
          <B p={[0.78, 0.055, 0.17]} s={[0.26, 0.012, 0.16]} m={PAPER_MAT} />
          <B p={[0.78, 0.12, 0.094]} s={[0.3, 0.03, 0.01]} m={BLACK_MAT} />
          {/* ふたの合わせ目・排紙トレイの両わきの縁・操作パネル（ボタン2つ） */}
          <B p={[0.78, 0.155, -0.08]} s={[0.424, 0.008, 0.344]} m={PRINTER_SEAM_MAT} />
          <B p={[0.616, 0.052, 0.14]} s={[0.012, 0.03, 0.1]} m={PRINTER_MAT} />
          <B p={[0.944, 0.052, 0.14]} s={[0.012, 0.03, 0.1]} m={PRINTER_MAT} />
          <B p={[0.9, 0.203, 0.068]} s={[0.11, 0.008, 0.028]} m={DARK_MAT} />
          <B p={[0.88, 0.209, 0.068]} s={[0.014, 0.008, 0.014]} m={PRINTER_BTN_MAT} />
          <B p={[0.905, 0.209, 0.068]} s={[0.014, 0.008, 0.014]} m={PAPER_MAT} />
        </group>
        {/* パソコン本体は1台だけ。机の北の下に隠す（インターネット用の飾りは置かない） */}
        <B p={[0.5, 0.21, 0.1]} s={[0.4, 0.42, 0.2]} m={BLACK_MAT} />
      </group>
      {/* 電子カルテ：手前（南）がメイン、奥（北）がサブ。医師のほうへ少し向ける */}
      <group position={[0, top, 0]}>
        <Monitor x={m.main.x} z={m.main.z} yaw={m.main.yaw} w={m.main.w} h={m.main.h} y={sy} />
        <Monitor x={m.sub.x} z={m.sub.z} yaw={m.sub.yaw} w={m.sub.w} h={m.sub.h} y={sy} />
      </group>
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
      {/* 座面のクッション（上端 0.48・幅と奥行き 0.45 は元のまま） */}
      <RoundedBox args={[0.45, 0.09, 0.45]} radius={0.04} smoothness={5} position={[0, seatH - 0.015, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.7} />
      </RoundedBox>
      {/* 背もたれ（-z 側）：厚みのあるクッションと、座面につなぐ支え */}
      <RoundedBox args={[0.43, 0.42, 0.07]} radius={0.034} smoothness={5} position={[0, seatH + 0.265, -0.19]} castShadow>
        <meshStandardMaterial color={color} roughness={0.7} />
      </RoundedBox>
      <mesh position={[0, 0.53, -0.213]} geometry={softBox([0.07, 0.3, 0.022])} material={FRAME_MAT} />
      <mesh position={[0, 0.384, -0.1]} geometry={softBox([0.07, 0.022, 0.25])} material={FRAME_MAT} />
      {/* 座面の裏の受け皿・支柱（メッキ）・5本脚とキャスター */}
      <mesh position={[0, 0.382, 0]} material={FRAME_MAT} castShadow>
        <cylinderGeometry args={[0.15, 0.11, 0.022, 32]} />
      </mesh>
      <mesh position={[0, 0.31, 0]} material={CHROME_MAT} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.14, 24]} />
      </mesh>
      <mesh position={[0, 0.16, 0]} material={CHROME_MAT} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.16, 24]} />
      </mesh>
      <StarBase reach={0.225} />
    </group>
  )
}

/** 椅子の足元：脚のつけねと、5本脚・キャスター。reach は中心からキャスターまでの距離 */
function StarBase({ reach }: { reach: number }) {
  return (
    <group>
      <mesh position={[0, 0.075, 0]} material={FRAME_MAT} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 0.05, 24]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation={[0, (i * 2 * Math.PI) / 5, 0]}>
          <mesh position={[reach / 2, 0.06, 0]} rotation={[0, 0, -0.18]} geometry={softBox([reach + 0.02, 0.025, 0.04])} material={FRAME_MAT} castShadow />
          {/* キャスターの軸と車輪 */}
          <mesh position={[reach, 0.04, 0]} material={FRAME_MAT}>
            <cylinderGeometry args={[0.009, 0.009, 0.024, 12]} />
          </mesh>
          <mesh position={[reach, 0.025, 0]} scale={[1, 1, 0.7]}>
            <sphereGeometry args={[0.025, 16, 12]} />
            <meshStandardMaterial color="#222" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** 診察用ベッド（東の壁ぎわ） */
function ExamBed() {
  return (
    <group position={[2.58, 0, -1.35]}>
      {/* 天板のクッション */}
      <RoundedBox args={[0.72, 0.1, 1.86]} radius={0.048} smoothness={6} position={[0, 0.58, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#35caba" />
      </RoundedBox>
      {/* 上に敷く使い捨ての紙（中央の帯） */}
      <mesh position={[0, 0.632, 0.05]} receiveShadow geometry={softBox([0.5, 0.004, 1.6])}>
        <meshStandardMaterial color="#fff9ed" />
      </mesh>
      {/* 枕（北の端） */}
      <RoundedBox args={[0.5, 0.08, 0.3]} radius={0.038} smoothness={4} position={[0, 0.67, -0.74]} castShadow>
        <meshStandardMaterial color="#c2f4ff" />
      </RoundedBox>
      {/* 枠（金属）と4本脚。箱に見えないよう、下を空ける */}
      <mesh position={[0, 0.5, 0]} castShadow geometry={softBox([0.76, 0.06, 1.9])}>
        <meshStandardMaterial color="#bfe3f4" metalness={0.05} roughness={0.5} />
      </mesh>
      {/* 丸い脚と、床に当たる丸い足 */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx},${sz}`} position={[sx * 0.33, 0, sz * 0.88]}>
            <mesh position={[0, 0.25, 0]} castShadow material={BED_LEG_MAT}>
              <cylinderGeometry args={[0.034, 0.03, 0.46, 20]} />
            </mesh>
            <mesh position={[0, 0.015, 0]} material={DARK_MAT}>
              <cylinderGeometry args={[0.036, 0.04, 0.03, 20]} />
            </mesh>
          </group>
        )),
      )}
      {/* 脚をつなぐ下の棒（横と、頭側・足側） */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.33, 0.12, 0]} geometry={softBox([0.03, 0.03, 1.76])} material={BED_LEG_MAT} />
      ))}
      {[-1, 1].map((sz) => (
        <mesh key={sz} position={[0, 0.12, sz * 0.88]} rotation={[0, 0, Math.PI / 2]} material={BED_LEG_MAT}>
          <cylinderGeometry args={[0.014, 0.014, 0.66, 12]} />
        </mesh>
      ))}
      {/* 敷き紙のロール（足側の端） */}
      <mesh position={[0, 0.666, 0.83]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.034, 0.034, 0.5, 24]} />
        <meshStandardMaterial color="#fff9ed" />
      </mesh>
      <mesh position={[0, 0.666, 0.83]} rotation={[0, 0, Math.PI / 2]} material={FRAME_MAT}>
        <cylinderGeometry args={[0.012, 0.012, 0.53, 12]} />
      </mesh>
    </group>
  )
}

/** 丸椅子の座面の断面：下の角は小さく、上の角は大きく丸め、上面はわずかにふくらむ（半径 0.2・厚み 0.06 のまま） */
const STOOL_SEAT_PROFILE = (() => {
  const R = 0.2
  const lo = 0.012
  const hi = 0.026
  const pts: Vector2[] = [new Vector2(0.001, -0.03), new Vector2(R - lo, -0.03)]
  for (let i = 1; i <= 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 10
    pts.push(new Vector2(R - lo + lo * Math.cos(a), -0.03 + lo + lo * Math.sin(a)))
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i * Math.PI) / 16
    pts.push(new Vector2(R - hi + hi * Math.cos(a), 0.024 - hi + hi * Math.sin(a)))
  }
  // 上面：ふちから中心へ、ゆるい丸み
  for (let i = 1; i <= 6; i++) {
    const k = i / 6
    pts.push(new Vector2(Math.max(0.001, (R - hi) * (1 - k)), 0.024 + 0.006 * Math.sin((k * Math.PI) / 2)))
  }
  return pts
})()

/** 患者用の丸椅子：背もたれなし。座面は椅子と同じ高さ、中央に支柱、足元は5本脚のキャスター */
function Stool({ position, color }: { position: [number, number, number]; color: string }) {
  const seatH = 0.45
  const chrome = <meshStandardMaterial color="#d3d8dd" metalness={0.55} roughness={0.28} />
  return (
    <group position={position}>
      {/* 座面（丸いクッション） */}
      <mesh position={[0, seatH, 0]} castShadow receiveShadow>
        <latheGeometry args={[STOOL_SEAT_PROFILE, 32]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {/* 座面の縫い目（ふちの細い線） */}
      <mesh position={[0, seatH - 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.1995, 0.004, 8, 32]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {/* 座面の裏の受け皿 */}
      <mesh position={[0, seatH - 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.11, 0.022, 32]} />
        <meshStandardMaterial color="#444" roughness={0.6} />
      </mesh>
      {/* 支柱（メッキ）：上は細いシャフト、下は太いガスシリンダー */}
      <mesh position={[0, 0.32, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.2, 24]} />
        {chrome}
      </mesh>
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.16, 24]} />
        {chrome}
      </mesh>
      <mesh position={[0, 0.243, 0]}>
        <cylinderGeometry args={[0.034, 0.034, 0.012, 24]} />
        <meshStandardMaterial color="#444" roughness={0.6} />
      </mesh>
      <StarBase reach={0.2} />
    </group>
  )
}

export function ExamRoom() {
  return (
    <group>
      <Floor />
      <Walls />
      <Desk />
      {/* 医師の椅子：患者と向かい合う（机は右手＝西） */}
      <Chair position={[DOCTOR_SEAT.x, 0, DOCTOR_SEAT.z]} rotationY={DOCTOR_SEAT.facing} color="#126ca7" />
      {/* 患者の丸椅子：ドアを入ってすぐ、医師と向かい合う */}
      <Stool position={[PATIENT_SEAT.x, 0, PATIENT_SEAT.z]} color="#48bd80" />
      <ExamBed />
    </group>
  )
}
