import { BoxGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const shapes = new Map<string, BufferGeometry>()

export function softBox(size: [number, number, number]) {
  const key = size.join(',')
  let shape = shapes.get(key)
  if (!shape) {
    const thickness = Math.min(...size)
    shape = thickness < 0.008
      ? new BoxGeometry(...size)
      : new RoundedBoxGeometry(...size, Math.max(...size) >= 0.4 ? 3 : 2, Math.min(0.032, thickness * 0.38))
    shapes.set(key, shape)
  }
  return shape
}
