import { EMR_MONITORS } from './layout'

/** 電子カルテのモニターの範囲と、パソコンを使うときの目の位置（モニターの座標は layout.ts の EMR_MONITORS） */
export { EMR_MONITORS }

const list = Object.values(EMR_MONITORS)
const left = Math.min(...list.map((m) => m.x - m.w / 2))
const right = Math.max(...list.map((m) => m.x + m.w / 2))
const bottom = Math.min(...list.map((m) => m.y - m.h / 2))
const top = Math.max(...list.map((m) => m.y + m.h / 2))

/** すべてのモニターを囲む箱（中心と大きさ）。クリックの範囲に使う */
export const MONITORS_BOX = {
  x: (left + right) / 2,
  y: (bottom + top) / 2,
  z: list[0].z,
  w: right - left,
  h: top - bottom,
}

/**
 * パソコンを使うときの目の位置と向き：メインのモニターの正面。画面の横幅が視界の6割ほどになる距離まで寄る
 * （縦の視野 70 度・横縦比 1.6 のとき、距離 d で見える幅は約 2.24 d）。
 * 隣のサブモニターと机が、視界の端に入る。
 */
const main = EMR_MONITORS.main
const eyeDistance = main.w / (0.6 * 2.24)
// 画面の向き（法線）は (sin yaw, cos yaw)。その方向へ離れ、画面のほうへ向く
export const PC_EYE = {
  x: main.x + Math.sin(main.yaw) * eyeDistance,
  y: main.y,
  z: main.z + Math.cos(main.yaw) * eyeDistance,
}
export const PC_YAW = main.yaw

/** 画面に出す HTML の大きさ（px）。モニターの縦横比に合わせる */
export const SCREEN_PX = { w: 720, h: Math.round((720 * main.h) / main.w) }
