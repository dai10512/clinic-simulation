import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react'
import { useAnimations, useGLTF } from '@react-three/drei'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import {
  AnimationAction,
  Box3,
  Group,
  LoopOnce,
  LoopRepeat,
  Material,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Object3D,
} from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'

/**
 * glb（Quaternius「Ultimate Animated Character Pack」・CC0）の人物。docs/assets-credits.md 参照。
 * 3 人とも同じ骨格（23 本）で、同じアニメーションの組を持つ。
 */
export type HumanRole = 'doctor' | 'patient' | 'nurse'
export type HumanAnim = 'idle' | 'walk' | 'sit' | 'standUp'

const BASE = `${import.meta.env.BASE_URL}models/people/`
const FILES = {
  doctor: 'doctor.glb',
  nurse: 'nurse.glb',
  patient: 'patient_m.glb',
  patientFemale: 'patient_f.glb',
} as const

/** 役ごとに、塗り替えられる材質の名前（素材側の名前） */
const MATERIALS: Record<HumanRole, { shirt: string[]; pants: string[]; hair: string[]; skin: string[] }> = {
  doctor: { shirt: ['Main'], pants: ['Black'], hair: ['Hair'], skin: ['Skin'] },
  nurse: { shirt: ['Main'], pants: ['Black'], hair: ['Hair'], skin: ['Skin'] },
  patient: { shirt: ['Shirt'], pants: ['Pants'], hair: ['Hair'], skin: ['Skin'] },
}

/** 素材の肌は黒く出るので、指定がなければこの色にする */
const DEFAULT_SKIN = '#e2b995'
/** 見せない材質（患者の山高帽など） */
const HIDDEN = ['Hat']

/** アニメーション名 → 素材の中のクリップ名。sit / standUp は 1 回だけ再生して最後の姿勢で止める */
const CLIPS: Record<HumanAnim, { clip: string; once: boolean }> = {
  idle: { clip: 'Idle', once: false },
  walk: { clip: 'Walk', once: false },
  sit: { clip: 'SitDown', once: true },
  standUp: { clip: 'StandUp', once: true },
}

/** 後で関節を回したり、手・ひざの位置を読んだりするための口 */
export type HumanHandle = {
  /** 人物全体（位置・向きはここに置く） */
  root: Group
  /** 骨の名前から骨を引く（例：'Fist.L'・'LowerLeg.R'）。無ければ null */
  bone: (name: BoneName) => Object3D | null
  leftHand: Object3D | null
  rightHand: Object3D | null
  leftKnee: Object3D | null
  rightKnee: Object3D | null
  /** アニメを命令で切り替える（毎フレーム呼んでよい。同じ動きなら何もしない）。instant は最後の姿勢へ即座に移る */
  play: (anim: HumanAnim, opts?: { speed?: number; instant?: boolean }) => void
}

export type BoneName =
  | 'Hips' | 'Abdomen' | 'Torso' | 'Neck' | 'Head'
  | 'Shoulder.L' | 'UpperArm.L' | 'LowerArm.L' | 'Fist.L'
  | 'Shoulder.R' | 'UpperArm.R' | 'LowerArm.R' | 'Fist.R'
  | 'UpperLeg.L' | 'LowerLeg.L' | 'Foot.L'
  | 'UpperLeg.R' | 'LowerLeg.R' | 'Foot.R'

type HumanProps = Omit<ThreeElements['group'], 'ref'> & {
  role: HumanRole
  /** 患者だけ。女性のモデルにする */
  female?: boolean
  anim?: HumanAnim
  /** 再生の速さ（歩きの速さ・すり足の歩幅の見せ方に使う）。既定 1 */
  speed?: number
  /** 立ったときの背の高さ（m）。既定は役ごと（医師 1.7・看護師 1.6・患者 1.58） */
  height?: number
  /** 服・髪・肌の色（'#rrggbb'）。省略した部分は素材のまま */
  colors?: { shirt?: string; pants?: string; hair?: string; skin?: string }
  /** アニメーションの切り替えにかける秒数。既定 0.25 */
  fade?: number
  ref?: Ref<HumanHandle>
  /** アニメの更新の直後に毎フレーム呼ばれる。骨を回して診察の動きを重ねる（mixer が毎フレーム骨を上書きするため） */
  afterMixer?: React.RefObject<(() => void) | null>
}

const DEFAULT_HEIGHT: Record<HumanRole, number> = { doctor: 1.7, nurse: 1.6, patient: 1.58 }

export function Human({
  role,
  female = false,
  anim = 'idle',
  speed = 1,
  height,
  colors,
  fade = 0.25,
  ref,
  afterMixer,
  ...group
}: HumanProps) {
  const file = role === 'patient' && female ? FILES.patientFemale : FILES[role]
  const { scene, animations } = useGLTF(BASE + file)
  const colorsKey = `${colors?.shirt}|${colors?.pants}|${colors?.hair}|${colors?.skin}`
  const targetH = height ?? DEFAULT_HEIGHT[role]

  // 骨格つきのモデルは、そのまま複製すると骨が共有される。専用の複製を作る
  const { object, scale, footY } = useMemo(() => {
    const object = cloneSkinned(scene) as Object3D
    const own = new Map<Material, Material>()
    const names = MATERIALS[role]
    object.traverse((o) => {
      if (!(o instanceof Mesh)) return
      o.castShadow = true
      o.receiveShadow = true
      o.frustumCulled = false // 動きで外に出る骨があっても消えないように
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      const next = mats.map((m) => {
        const have = own.get(m)
        if (have) return have
        const c: Material = m.clone()
        own.set(m, c)
        return c
      })
      o.material = Array.isArray(o.material) ? next : next[0]
    })
    // 色の塗り替え（材質の名前で）
    const paint = (list: string[], hex?: string) => {
      if (!hex) return
      own.forEach((m) => {
        if (list.includes(m.name) && m instanceof MeshStandardMaterial) m.color.set(hex)
      })
    }
    paint(names.shirt, colors?.shirt)
    paint(names.pants, colors?.pants)
    paint(names.hair, colors?.hair)
    paint(names.skin, colors?.skin ?? DEFAULT_SKIN)
    own.forEach((m) => {
      if (HIDDEN.includes(m.name)) m.visible = false
    })

    // 背の高さをそろえ、足の裏を y=0 にする
    object.updateMatrixWorld(true)
    const box = new Box3().setFromObject(object, true)
    const h = box.getSize(new Vector3()).y || 1
    const s = targetH / h
    return { object, scale: s, footY: -box.min.y * s }
    // colorsKey で色の変更を拾う
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, role, targetH, colorsKey])

  const root = useRef<Group>(null)
  const { actions } = useAnimations(animations, root)

  // 骨の引き出し
  const bones = useMemo(() => {
    const m = new Map<string, Object3D>()
    object.traverse((o) => o.name && m.set(o.name, o))
    return m
  }, [object])

  // アニメーションの切り替え（前のをフェードアウトさせながら次をフェードイン）
  const current = useRef<{ anim: HumanAnim; action: AnimationAction } | null>(null)
  const play = useCallback<HumanHandle['play']>(
    (a, opts) => {
      const spec = CLIPS[a]
      const next = actions[spec.clip]
      if (!next) return
      const prev = current.current
      const sp = opts?.speed ?? 1
      if (prev?.anim === a) {
        prev.action.setEffectiveTimeScale(sp)
        return
      }
      const f = opts?.instant ? 0 : fade
      next.reset()
      next.setLoop(spec.once ? LoopOnce : LoopRepeat, spec.once ? 1 : Infinity)
      next.clampWhenFinished = true
      next.setEffectiveTimeScale(sp)
      next.setEffectiveWeight(1)
      if (opts?.instant && spec.once) next.time = next.getClip().duration
      next.fadeIn(f).play()
      if (prev) prev.action.fadeOut(f)
      current.current = { anim: a, action: next }
    },
    [actions, fade],
  )

  useImperativeHandle(
    ref,
    () => ({
      get root() {
        return root.current!
      },
      bone: (n) => bones.get(n) ?? null,
      leftHand: bones.get('Fist.L') ?? null,
      rightHand: bones.get('Fist.R') ?? null,
      leftKnee: bones.get('LowerLeg.L') ?? null,
      rightKnee: bones.get('LowerLeg.R') ?? null,
      play,
    }),
    [bones, play],
  )

  // 宣言的に anim を渡す使い方（見本など）。命令で切り替える側は anim を変えない
  useEffect(() => {
    play(anim, { speed })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim, play])
  useEffect(() => {
    current.current?.action.setEffectiveTimeScale(speed)
  }, [speed])

  // useAnimations の更新より後に登録されるので、ここは mixer のあとに動く
  useFrame(() => afterMixer?.current?.())

  return (
    <group ref={root} {...group}>
      <group scale={scale} position-y={footY}>
        <primitive object={object} />
      </group>
    </group>
  )
}

export function preloadHumans() {
  Object.values(FILES).forEach((f) => useGLTF.preload(BASE + f))
}
