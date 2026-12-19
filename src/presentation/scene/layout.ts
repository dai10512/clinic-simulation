/**
 * クリニックの間取り（床の上の x・z、メートル）。歩ける場所と、通れない家具をここにまとめる。
 * 診察室 x[-3,3] z[-2.5,2.5] ／ 廊下 x[-3,3] z[2.5,4.5] ／ 受付・待合 x[-9,-3] z[-2.5,6.5]
 */
export type Rect = { x0: number; x1: number; z0: number; z1: number }

/** 体の半径。壁や家具とこれだけ離す */
export const BODY_RADIUS = 0.25

export const ROOMS = {
  exam: { x0: -3, x1: 3, z0: -2.5, z1: 2.5 },
  corridor: { x0: -3, x1: 3, z0: 2.5, z1: 4.5 },
  lobby: { x0: -9, x1: -3, z0: -2.5, z1: 6.5 },
} satisfies Record<string, Rect>

/** 診察室のドア（手前の壁 z = 2.5） */
export const EXAM_DOOR = { x: -1.6, width: 0.9, height: 2.05 }

/** 医師の机：西の壁ぎわ。長辺が壁にそい、使う側（ローカルの +z）が東（診察室の中）を向く（yaw = π/2） */
export const DESK = { x: -2.65, z: -0.5, yaw: Math.PI / 2 }

/**
 * 電子カルテの2枚のモニター（世界の座標、メートル）。机は西の壁ぎわ。医師は (-1.7, -0.6) で患者（南）を向いて座り、机は医師の右手（西）にある。
 * 画面の中心 x・y・z と、画面の幅 w・高さ h。yaw は画面の正面（+z）をどれだけ回したか（正面を医師のほうへ向ける）。
 * メイン（カルテ）が医師の手前（南寄り）、サブ（問診票・画像）がその奥（北寄り）。main が先頭
 */
export const EMR_MONITORS = {
  main: { x: -2.72, y: 0.98, z: -0.12, w: 0.44, h: 0.26, yaw: 1.9 },
  sub: { x: -2.72, y: 0.98, z: -0.66, w: 0.44, h: 0.26, yaw: 1.65 },
}

const R = BODY_RADIUS
const shrink = (r: Rect): Rect => ({ x0: r.x0 + R, x1: r.x1 - R, z0: r.z0 + R, z1: r.z1 - R })

/** 体の中心が入れる場所。ドアの通り道は、開いているときだけ */
function walkable(doorOpen: boolean): Rect[] {
  const areas = [shrink(ROOMS.exam), shrink(ROOMS.corridor), shrink(ROOMS.lobby)]
  // 廊下と待合のつなぎ目（壁がなく、ひと続き）
  areas.push({ x0: -3.5, x1: -2.5, z0: 2.5 + R, z1: 4.5 - R })
  if (doorOpen) {
    const half = EXAM_DOOR.width / 2 - R
    areas.push({ x0: EXAM_DOOR.x - half, x1: EXAM_DOOR.x + half, z0: 2.0, z1: 3.0 })
  }
  // 屋外（玄関 z = 6.5、x = -6 の開口からつながる）。生け垣の内側
  areas.push({ x0: -13.5, x1: -3, z0: 6.5 + R, z1: 19.5 }) // 庭と駐車場の西側
  areas.push({ x0: -3, x1: 7.5, z0: 8.0, z1: 19.5 }) // 駐車場の東側（建物の前の生け垣 z = 7.5 の南）
  areas.push({ x0: -6.65, x1: -5.35, z0: 6.0, z1: 7.0 }) // 玄関の通り道（開口の幅 1.8 から体の半径を引いた）
  return areas
}

/** 通れない家具・人（中心 x・z と幅・奥行き） */
export const OBSTACLES = [
  // 診察室
  { x: -2.65, z: -0.5, w: 0.7, d: 1.4 }, // 机（西の壁ぎわ）
  { x: 2.55, z: -1.35, w: 0.8, d: 1.9 }, // 診察用ベッド（東の壁ぎわ）
  { x: -1.7, z: 0.5, w: 0.5, d: 0.5 }, // 患者の椅子
  { x: -1.7, z: -0.6, w: 0.5, d: 0.5 }, // 医師の椅子
  { x: 1.7, z: -0.75, w: 0.4, d: 0.4 }, // 看護師
  { x: 1.6, z: -2.25, w: 0.7, d: 0.45 }, // 流し
  { x: -2.62, z: 1.0, w: 0.36, d: 1.0 }, // 書類棚
  { x: 0.6, z: -2.2, w: 0.5, d: 0.4 }, // 備品ワゴン
  { x: 2.65, z: 2.15, w: 0.4, d: 0.4 }, // 観葉植物
  // 廊下
  { x: 1.0, z: 4.25, w: 1.4, d: 0.45 }, // 長椅子
  // 受付・待合
  { x: -6, z: -1.0, w: 3.2, d: 0.6 }, // 受付カウンター
  { x: -6, z: -2.25, w: 3.2, d: 0.5 }, // カウンターの奥の棚（受付の人はカウンターと棚のあいだに立つ）
  { x: -6.3, z: 1.6, w: 2.6, d: 0.55 }, // 長椅子（前）
  { x: -6.3, z: 3.0, w: 2.6, d: 0.55 }, // 長椅子（後ろ）
  { x: -8.6, z: 4.6, w: 0.5, d: 0.8 }, // 雑誌の棚
  { x: -8.6, z: -2.1, w: 0.5, d: 0.5 }, // 観葉植物
  { x: -3.5, z: 6.1, w: 0.5, d: 0.5 }, // 観葉植物
  // 屋外
  { x: -0.35, z: 11.05, w: 1.5, d: 3.4 }, // 車（白）
  { x: 4.65, z: 11.05, w: 1.5, d: 3.4 }, // 車（青）
  { x: -1.35, z: 17.75, w: 1.5, d: 3.4 }, // 車（赤）
  { x: 6.15, z: 17.75, w: 1.5, d: 3.4 }, // 車（銀）
  { x: 6.9, z: 11.1, w: 0.9, d: 2.8 }, // 自転車置き場
  { x: -11, z: 9.8, w: 3.2, d: 1.1 }, // 花壇
  { x: -10.5, z: 12.8, w: 1.6, d: 0.5 }, // 長椅子
  { x: -13.0, z: 13.2, w: 0.5, d: 1.6 }, // 長椅子（西）
  { x: -12.5, z: 8.4, w: 0.4, d: 0.4 }, // 木
  { x: -12.3, z: 17.8, w: 0.4, d: 0.4 }, // 木
  { x: -9.6, z: 17.6, w: 0.4, d: 0.4 }, // 木
  { x: 7.3, z: 14.6, w: 0.4, d: 0.4 }, // 木
  { x: -9.2, z: 9.2, w: 0.4, d: 0.4 }, // 木
  { x: -8.6, z: 18.4, w: 2.0, d: 0.3 }, // 立て看板
  { x: -8.15, z: 7.0, w: 1.2, d: 0.6 }, // 低木（玄関の西）
  { x: -3.9, z: 7.0, w: 1.0, d: 0.6 }, // 低木（玄関の東）
  { x: -4.6, z: 8.3, w: 0.2, d: 0.2 }, // P の標識
  { x: -3.35, z: 8.8, w: 0.2, d: 0.2 }, // 車いす専用の標識
]

function inside(o: (typeof OBSTACLES)[number], x: number, z: number) {
  return Math.abs(x - o.x) < o.w / 2 + R && Math.abs(z - o.z) < o.d / 2 + R
}

/** 動いた先に入れるか。いま中にいる障害物（座っていた椅子など）からは、出る向きに動ける */
export function canMoveTo(fromX: number, fromZ: number, x: number, z: number, doorOpen: boolean) {
  const inArea = walkable(doorOpen).some((a) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1)
  if (!inArea) return false
  return OBSTACLES.every((o) => inside(o, fromX, fromZ) || !inside(o, x, z))
}

/**
 * 歩いて押せるドアの通り道。ドアごとに id と、その通り道の範囲を持つ。
 * 閉まったドアに向かって歩くと開く（扉はいつでも開けられるので、行き止まりにしない）。
 */
export function doorAt(x: number, z: number): 'exam' | null {
  const half = EXAM_DOOR.width / 2 - R
  if (Math.abs(x - EXAM_DOOR.x) <= half && z >= 2.0 && z <= 3.0) return 'exam'
  return null
}
