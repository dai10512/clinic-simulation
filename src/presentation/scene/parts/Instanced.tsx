import { useLayoutEffect, useRef } from 'react'
import { Color, Matrix4, Quaternion, Vector3, type BufferGeometry, type InstancedMesh, type Material } from 'three'

/** 1つの実体の置き方：位置・大きさ・y 軸まわりの回転・色（色は素材の色に掛かる） */
export type Item = { p: [number, number, number]; s?: [number, number, number]; ry?: number; c?: string }

const UP = new Vector3(0, 1, 0)
const m = new Matrix4()
const q = new Quaternion()
const pos = new Vector3()
const scl = new Vector3()
const col = new Color()

/**
 * 同じ形を、まとめて1回の描画で出す（InstancedMesh）。木・低木・車の部品など、数が多いものに使う。
 * geometry と material は呼び出し側で共有する。色を変えたいときは、素材を白にして items の c を使う。
 */
export function Instanced({
  geometry,
  material,
  items,
  castShadow = false,
}: {
  geometry: BufferGeometry
  material: Material
  items: Item[]
  castShadow?: boolean
}) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    items.forEach((it, i) => {
      q.setFromAxisAngle(UP, it.ry ?? 0)
      pos.set(...it.p)
      scl.set(...(it.s ?? [1, 1, 1]))
      m.compose(pos, q, scl)
      mesh.setMatrixAt(i, m)
      if (it.c) mesh.setColorAt(i, col.set(it.c))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [items])
  return (
    <instancedMesh
      key={items.length}
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      frustumCulled={false}
    />
  )
}
