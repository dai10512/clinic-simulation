import { EMR_MONITORS } from './layout'

/** 電子カルテのモニターの範囲と、パソコンを使うときの目の位置（モニターの座標は layout.ts の EMR_MONITORS） */
export { EMR_MONITORS }

const list = Object.values(EMR_MONITORS)
const THICK = 0.03
// モニターごとの世界の範囲（yaw で回した幅と厚み）
const extents = list.map((m) => {
  const hx = (m.w / 2) * Math.abs(Math.cos(m.yaw)) + THICK * Math.abs(Math.sin(m.yaw))
  const hz = (m.w / 2) * Math.abs(Math.sin(m.yaw)) + THICK * Math.abs(Math.cos(m.yaw))
  return { x0: m.x - hx, x1: m.x + hx, z0: m.z - hz, z1: m.z + hz }
})
const x0 = Math.min(...extents.map((e) => e.x0))
const x1 = Math.max(...extents.map((e) => e.x1))
const z0 = Math.min(...extents.map((e) => e.z0))
const z1 = Math.max(...extents.map((e) => e.z1))
const bottom = Math.min(...list.map((m) => m.y - m.h / 2))
const top = Math.max(...list.map((m) => m.y + m.h / 2))

/** すべてのモニターを囲む箱（中心と大きさ、世界の軸にそろえた範囲）。クリックの範囲に使う */
export const MONITORS_BOX = {
  x: (x0 + x1) / 2,
  y: (bottom + top) / 2,
  z: (z0 + z1) / 2,
  dx: x1 - x0,
  dz: z1 - z0,
  h: top - bottom,
}

/**
 * パソコンを使うときの目の位置と向き：メインのモニターの正面。画面の横幅が視界の6割ほどになる距離まで寄る
 * （縦の視野 70 度・横縦比 1.6 のとき、距離 d で見える幅は約 2.24 d）。
 * 画面の向き（法線）は (sin yaw, cos yaw)。その方向へ離れ、画面のほうへ向く（カメラ yaw 0 は -z を見るので、同じ yaw で画面の正面を向く）。
 */
const main = EMR_MONITORS.main
const eyeDistance = main.w / (0.6 * 2.24)
export const PC_EYE = {
  x: main.x + Math.sin(main.yaw) * eyeDistance,
  y: main.y,
  z: main.z + Math.cos(main.yaw) * eyeDistance,
}
export const PC_YAW = main.yaw

/** 画面に出す HTML の大きさ（px）。モニターの縦横比に合わせる */
export const SCREEN_PX = { w: 720, h: Math.round((720 * main.h) / main.w) }
