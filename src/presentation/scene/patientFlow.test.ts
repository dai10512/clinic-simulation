import { describe, expect, it } from 'vitest'
import { canMoveTo } from './layout'
import { benchSeat, routeLeave, routeToRoom, type Waypoint } from './patientFlow'

/** 道すじを 5cm ごとにたどり、歩けない場所・家具に入らないか確かめる（ドアは開いているものとする） */
function blockedAt(start: { x: number; z: number }, route: Waypoint[]) {
  let { x, z } = start
  for (const w of route) {
    const n = Math.ceil(Math.hypot(w.x - x, w.z - z) / 0.05)
    for (let i = 1; i <= n; i++) {
      const nx = x + ((w.x - x) * i) / n
      const nz = z + ((w.z - z) * i) / n
      if (!canMoveTo(x, z, nx, nz, true)) return { x: nx, z: nz }
      x = nx
      z = nz
    }
  }
  return null
}

describe('患者の道すじ', () => {
  for (let i = 0; i < 6; i++) {
    it(`席${i}から診察室へ歩ける`, () => {
      const seat = benchSeat(i)
      expect(blockedAt(seat, routeToRoom(seat).slice(0, -1))).toBeNull()
    })
  }
  it('診察室から受付を通って玄関の手前まで歩ける', () => {
    // 玄関から外（最後の1点）は、床の外なので調べない
    expect(blockedAt({ x: -1.7, z: 0.35 }, routeLeave().slice(0, -1))).toBeNull()
  })
})
