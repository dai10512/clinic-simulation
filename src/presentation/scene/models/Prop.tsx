import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import { Box3, Mesh, Vector3, type Object3D } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'

/** public/models/props/ にある小物・家具（Kenney・CC0）。docs/assets-credits.md 参照 */
export const PROP_FILES = {
  desk: 'desk',
  chair: 'chair',
  monitor: 'monitor',
  keyboard: 'keyboard',
  bench: 'bench',
  shelf: 'shelf',
  sink: 'sink',
  toilet: 'toilet',
  plant: 'plant',
  plantSmall: 'plantSmall',
  bed: 'bed',
  sofa: 'sofa',
  tree: 'tree',
  car: 'car',
} as const
export type PropName = keyof typeof PROP_FILES

const url = (name: PropName) => `${import.meta.env.BASE_URL}models/props/${PROP_FILES[name]}.glb`

type PropProps = Omit<ThreeElements['group'], 'ref'> & {
  name: PropName
  /**
   * 目標の大きさ（メートル）。指定した軸だけ合わせる。
   * 複数指定したときは、全部がこの値に収まる一番小さい倍率で、縦横比は保つ。
   * 全部省略すると、素材そのままの大きさ。
   */
  size?: { w?: number; h?: number; d?: number }
  /** true なら縦横比を無視して、指定した軸だけ引き伸ばす（箱型の置き換え向け） */
  stretch?: boolean
  /** 原点の置き方。'bottom-center'（既定）は、底の中央が原点。'center' は箱の中心 */
  origin?: 'bottom-center' | 'center'
  castShadow?: boolean
  receiveShadow?: boolean
}

/**
 * 小物・家具の glb を読み込み、目標の大きさ（メートル）にそろえて置く。
 * 前方向はローカルの +z（素材の向きに従う。逆なら rotation で直す）。
 */
export function Prop({
  name,
  size,
  stretch = false,
  origin = 'bottom-center',
  castShadow = true,
  receiveShadow = true,
  ...group
}: PropProps) {
  const { scene } = useGLTF(url(name))
  const { object, scale, offset } = useMemo(() => {
    const object = cloneSkinned(scene) as Object3D
    object.traverse((o) => {
      if (o instanceof Mesh) {
        o.castShadow = castShadow
        o.receiveShadow = receiveShadow
      }
    })
    object.updateMatrixWorld(true)
    const box = new Box3().setFromObject(object)
    const dim = box.getSize(new Vector3())
    const want = [size?.w, size?.h, size?.d]
    const have = [dim.x, dim.y, dim.z]
    const scale = new Vector3(1, 1, 1)
    if (stretch) {
      want.forEach((w, i) => w && have[i] > 0 && scale.setComponent(i, w / have[i]))
    } else {
      const ratios = want.map((w, i) => (w && have[i] > 0 ? w / have[i] : Infinity)).filter(Number.isFinite)
      if (ratios.length) scale.setScalar(Math.min(...ratios))
    }
    const c = box.getCenter(new Vector3())
    const offset = new Vector3(
      -c.x * scale.x,
      origin === 'center' ? -c.y * scale.y : -box.min.y * scale.y,
      -c.z * scale.z,
    )
    return { object, scale, offset }
  }, [scene, size?.w, size?.h, size?.d, stretch, origin, castShadow, receiveShadow])

  return (
    <group {...group}>
      <group position={offset} scale={scale}>
        <primitive object={object} />
      </group>
    </group>
  )
}

export function preloadProps(names: PropName[]) {
  names.forEach((n) => useGLTF.preload(url(n)))
}
