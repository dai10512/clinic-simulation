import { Limb, Shoe } from './parts/Limb'
import { Suspense, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { closeExamDoor, openExamDoor } from './patientDoor'
import { doctorBody } from './doctorState'
import { Hair } from './parts/Hair'
import { JointedArm } from './parts/JointedArm'
import { Torso } from './parts/Torso'
import { Face, type FaceAction } from './parts/Face'
import { Human, type HumanAnim, type HumanHandle } from './models/Human'
import { ASSET_SIT } from './models/seatOffsets'
import { applyBoneStaging } from './models/humanStaging'
import { useVisualStyle } from './visualStyle'
import { GRAY_HAIR, blockedByDoctor, isSeatedInRoom, type Look, type PatientStage, type Spot, type Waypoint } from './patientFlow'

/**
 * 箱とカプセルで組んだ仮の患者の人形。ローカルの +z が正面。
 * 関節（肩・肘・手首・股・膝）ごとに group を分けて動かす。後で glTF（.glb）のモデルに差し替える。
 */
export type Gait = 'none' | 'normal' | 'shuffling'
export type Pose = 'stand' | 'sit'
/** 座った姿勢で見せる診察の動き */
export type SeatedAction = 'none' | 'armFlex' | 'kneeReflex' | 'armsForward'
export type { FaceAction } from './parts/Face'
export type { Spot } from './patientFlow'

type Props = {
  /** 座る椅子。始めはここに座っている */
  seat: Spot
  /** 歩いてもらうときの出発点。ここから前へ往復する */
  walkStart: Spot
  /** 呼ばれる前に座っている場所（待合の長椅子） */
  bench: Spot
  /** 呼ばれたとき、長椅子から診察室の椅子までの道すじ。診察のあと帰るときの道すじ */
  routeIn: Waypoint[]
  routeOut: Waypoint[]
  /** 待つ・診察室にいる・帰る。待つに戻ると、長椅子に座り直す（次の来院） */
  stage: PatientStage
  look: Look
  pose?: Pose
  gait?: Gait
  tremor?: boolean
  action?: SeatedAction
  /** 顔の診察（おでこのしわ・目を閉じる）。palsy は動かない側（-1 = 患者の右） */
  face?: FaceAction
  /** 素材の見た目のとき、女性のモデルにする（症例の性別から） */
  female?: boolean
  /** 診察室の椅子に座り終えた・立ったときに呼ぶ（変わったときだけ） */
  onSeated?: (seated: boolean) => void
}

const NO_FACE: FaceAction = { kind: 'none', palsy: 0 }

/** 歩き方ごとの動きの大きさ（見た目のための仮の値） */
const GAIT_PARAMS = {
  normal: { cadence: 5, stride: 0.45, armLeft: 0.35, armRight: 0.35, speed: 0.6, lean: 0 },
  shuffling: { cadence: 8, stride: 0.12, armLeft: 0.12, armRight: 0.03, speed: 0.25, lean: 0.18 },
} as const
/** 椅子と出発点のあいだを移るときの歩き（診察の所見ではない、ふつうの移動） */
const TRANSIT = { cadence: 5, stride: 0.25, armLeft: 0.2, armRight: 0.2, speed: 0.45, lean: 0.05 }

/** 待合から診察室・玄関へ歩くふつうの速さ（診察の所見ではない） */
const FLOW = { cadence: 7.5, stride: 0.36, armLeft: 0.3, armRight: 0.3, speed: 1.2, lean: 0.03 }
/** 道すじの点に着いたとみなす距離（点の手前で曲がり始めて、角をなめらかにする） */
const REACH = 0.12

/** 往復する距離（ローカルの前方向） */
const WALK_RANGE = 1.4
/** 座ったときに腰を下げる量と、後ろへずらす量 */
const SIT_DROP = 0.36
const SIT_BACK = -0.12
/** 素材の人物：座ったときの補正（SitDown の最後の姿勢を椅子の座面に合わせる。実測で調整） */
/** 素材の人物の背の高さ（手作りの人形は約 1.8m。look.scale を掛けるので、ここは基準の高さ） */
const ASSET_HEIGHT = 1.65
/** 立つ・座るにかかる速さ（1秒あたり） */
const SIT_SPEED = 1.4
/** 向きを変える速さ（rad/秒） */
const TURN_SPEED = 3

const HALF_PI = Math.PI / 2

/** a を b へ、最大 step だけ近い回りで回す */
function turnToward(a: number, b: number, step: number) {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return Math.abs(diff) <= step ? b : a + Math.sign(diff) * step
}

/**
 * 患者は椅子に座っているのが基本。歩いてもらうときは、立ち上がって出発点まで歩き、
 * 往復したあと、また椅子まで歩いて座る（場所が一瞬で切り替わらないように）。
 */
export function Patient({
  seat,
  walkStart,
  bench,
  routeIn,
  routeOut,
  stage,
  look,
  pose = 'sit',
  gait = 'none',
  tremor = false,
  action = 'none',
  face = NO_FACE,
  female = false,
  onSeated,
}: Props) {
  const asset = useVisualStyle((v) => v.style) === 'assets'
  const human = useRef<HumanHandle>(null)
  const assetSit = useRef<Group>(null)
  /** 素材の人物：毎フレームの状態。afterMixer（アニメ更新の直後）で骨に重ねる */
  const live = useRef({ t: 0, seated: false, lean: 0, prevSit: -1, anim: '' as HumanAnim | '' })
  const afterMixer = useRef<(() => void) | null>(null)
  afterMixer.current = () => {
    const h = human.current
    if (!h) return
    const l = live.current
    applyBoneStaging(h, { t: l.t, seated: l.seated, tremor, action, lean: l.lean })
  }
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const upper = useRef<Group>(null)
  const lShoulder = useRef<Group>(null)
  const rShoulder = useRef<Group>(null)
  const lElbow = useRef<Group>(null)
  const rElbow = useRef<Group>(null)
  const rHand = useRef<Group>(null)
  const lHand = useRef<Group>(null)
  const lHip = useRef<Group>(null)
  const rHip = useRef<Group>(null)
  const lKnee = useRef<Group>(null)
  const rKnee = useRef<Group>(null)
  /** 毎フレーム立ち姿勢に戻す関節（配列を毎回作らない） */
  const joints = useRef([lHip, rHip, lKnee, rKnee, lShoulder, rShoulder, lElbow, rElbow])
  /** いまの場所・向き・座り具合（0 = 立つ、1 = 座る）と、往復の進み */
  const st = useRef({
    x: bench.x,
    z: bench.z,
    yaw: bench.yaw,
    sit: 1,
    gaitOn: false,
    gaitDist: 0,
    /** bench → toRoom → inRoom → leaving → gone */
    mode: 'bench' as 'bench' | 'toRoom' | 'inRoom' | 'leaving' | 'gone',
    wait: 0,
    waitYaw: 0,
  })
  /** これから通る道すじの点 */
  const queue = useRef<Waypoint[]>([])
  const reported = useRef(false)
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const m = st.current

    // 段階に合わせて、道すじを入れる。帰り始めるのは、椅子に着いてから
    if (stage === 'waiting' && m.mode !== 'bench') {
      // 次の来院：長椅子に座り直す
      Object.assign(m, { x: bench.x, z: bench.z, yaw: bench.yaw, sit: 1, gaitOn: false, mode: 'bench', wait: 0 })
      queue.current = []
      root.current!.visible = true
    } else if (stage === 'called' && m.mode === 'bench') {
      m.mode = 'toRoom'
      queue.current = routeIn.slice()
    } else if (stage === 'leaving' && m.mode === 'toRoom' && queue.current.length === 0) {
      m.mode = 'inRoom'
    }
    if (stage === 'leaving' && m.mode === 'inRoom' && m.sit >= 1) {
      m.mode = 'leaving'
      m.gaitOn = false
      queue.current = routeOut.slice()
    }
    if (m.mode === 'leaving' && queue.current.length === 0 && m.wait <= 0) {
      m.mode = 'gone'
      root.current!.visible = false
    }
    // 座り終えたか（変わったときだけ知らせる）
    const seatedNow = isSeatedInRoom(m.mode, m.sit)
    if (seatedNow !== reported.current) {
      reported.current = seatedNow
      onSeated?.(seatedNow)
    }
    if (m.mode === 'gone') return
    if (m.mode === 'toRoom' && queue.current.length === 0 && stage === 'called') m.mode = 'inRoom'

    const inRoom = m.mode === 'inRoom'
    const home = m.mode === 'bench' ? bench : seat
    const wantSeat = !inRoom || pose === 'sit' || gait === 'none'
    const goal = wantSeat ? home : walkStart
    let stride: typeof TRANSIT | null = null

    if (wantSeat) m.gaitOn = false
    const via = queue.current[0]
    if (m.wait > 0) {
      // 受付で会計：その場で立ち止まり、受付のほうを向く
      m.wait -= delta
      m.yaw = turnToward(m.yaw, m.waitYaw, TURN_SPEED * delta)
    } else if (via) {
      // 道すじの点を順にたどる。待つ点以外は止まらず、点の手前から次へ曲がる
      const dx = via.x - m.x
      const dz = via.z - m.z
      const dist = Math.hypot(dx, dz)
      if (m.sit > 0) {
        m.sit = Math.max(0, m.sit - delta * SIT_SPEED)
      } else if (dist < (via.wait ? 0.03 : REACH)) {
        queue.current.shift()
        if (via.door) openExamDoor()
        if (via.closeDoor) closeExamDoor()
        if (via.wait) {
          m.wait = via.wait
          m.waitYaw = via.yaw
        }
      } else {
        const want = Math.atan2(dx, dz)
        m.yaw = turnToward(m.yaw, want, TURN_SPEED * delta)
        // 向きが大きくずれているあいだは、その場で向きを変える（横滑りしない）
        const align = Math.max(0, Math.cos(want - m.yaw))
        const step = Math.min(dist, FLOW.speed * delta * align * align)
        const nx = m.x + (dx / dist) * step
        const nz = m.z + (dz / dist) * step
        // 医師の体が行く手にあるあいだは、その場で待つ（めり込まない）
        if (!blockedByDoctor(m.x, m.z, nx, nz, doctorBody.x, doctorBody.z)) {
          m.x = nx
          m.z = nz
          stride = FLOW
        }
      }
    } else if (m.gaitOn) {
      // 出発点から前へ進み、端で向きを変えて戻る
      const p = GAIT_PARAMS[gait as 'normal' | 'shuffling']
      stride = p
      m.gaitDist = (m.gaitDist + delta * p.speed) % (WALK_RANGE * 2)
      const d = m.gaitDist
      const forward = d < WALK_RANGE
      const along = forward ? d : WALK_RANGE * 2 - d
      m.x = walkStart.x + Math.sin(walkStart.yaw) * along
      m.z = walkStart.z + Math.cos(walkStart.yaw) * along
      m.yaw = turnToward(m.yaw, forward ? walkStart.yaw : walkStart.yaw + Math.PI, TURN_SPEED * 2 * delta)
    } else {
      const dx = goal.x - m.x
      const dz = goal.z - m.z
      const dist = Math.hypot(dx, dz)
      if (dist > 0.03) {
        if (m.sit > 0) {
          // まず立ち上がる
          m.sit = Math.max(0, m.sit - delta * SIT_SPEED)
        } else {
          // 行き先のほうを向いて歩く
          m.yaw = turnToward(m.yaw, Math.atan2(dx, dz), TURN_SPEED * delta)
          const step = Math.min(dist, TRANSIT.speed * delta)
          m.x += (dx / dist) * step
          m.z += (dz / dist) * step
          stride = TRANSIT
        }
      } else {
        m.x = goal.x
        m.z = goal.z
        m.yaw = turnToward(m.yaw, goal.yaw, TURN_SPEED * delta)
        const facing = Math.abs(Math.atan2(Math.sin(goal.yaw - m.yaw), Math.cos(goal.yaw - m.yaw))) < 0.01
        if (facing && wantSeat) m.sit = Math.min(1, m.sit + delta * SIT_SPEED)
        if (facing && !wantSeat) {
          m.gaitOn = true
          m.gaitDist = 0
        }
      }
    }

    // いったん立った姿勢に戻してから、座り具合と動きを重ねる
    root.current!.position.set(m.x, 0, m.z)
    root.current!.rotation.y = m.yaw
    const s = m.sit

    // 素材の人物：状態に合わせてアニメを切り替える（骨への重ねは afterMixer で）
    const lv = live.current
    lv.t = t
    lv.seated = s >= 1
    lv.lean = stride && gait === 'shuffling' && m.gaitOn ? 0.28 : 0
    if (asset && human.current) {
      let a: HumanAnim = 'idle'
      let speed = 1
      let instant = false
      if (s >= 1) {
        a = 'sit'
        speed = 1.35
        // 最初のコマ（や待合に戻った直後）は、座る動きを見せずに座った姿勢から始める
        instant = lv.anim !== 'sit' && (lv.prevSit < 0 || lv.prevSit >= 1 || lv.anim === '')
      } else if (stride) {
        a = 'walk'
        speed = stride === FLOW || stride === TRANSIT ? stride.speed / 1.1 : stride.speed / 1.1 + 0.15
      } else if (s > 0 && lv.prevSit >= 0 && s < lv.prevSit) {
        a = 'standUp'
        speed = 1.8
      } else if (s > 0 && s > lv.prevSit) {
        a = 'sit'
        speed = 1.35
      } else if (s > 0) {
        a = (lv.anim as HumanAnim) || 'idle'
        speed = a === 'standUp' ? 1.8 : 1.35
      }
      human.current.play(a, { speed, instant })
      lv.anim = a
      assetSit.current?.position.set(0, -ASSET_SIT.drop * s, ASSET_SIT.back * s)
    }
    lv.prevSit = s
    if (!body.current) return

    for (const g of joints.current) if (g.current) g.current.rotation.x = 0
    body.current.position.set(0, -SIT_DROP * s, SIT_BACK * s)
    lHip.current!.rotation.x = -HALF_PI * s
    rHip.current!.rotation.x = -HALF_PI * s
    lKnee.current!.rotation.x = HALF_PI * s
    rKnee.current!.rotation.x = HALF_PI * s
    lElbow.current!.rotation.x = -1.2 * s
    rElbow.current!.rotation.x = -1.2 * s
    upper.current!.rotation.x = stride ? stride.lean : 0

    if (stride) {
      const swing = Math.sin(t * stride.cadence)
      lHip.current!.rotation.x = swing * stride.stride
      rHip.current!.rotation.x = -swing * stride.stride
      // 腕は反対側の脚と同じ向きに振る
      lShoulder.current!.rotation.x = -swing * stride.armLeft
      rShoulder.current!.rotation.x = swing * stride.armRight
    }

    if (s >= 1) {
      if (action === 'armFlex') {
        // 右の肘をゆっくり曲げ伸ばしする（見た目のための仮の速さと幅）
        rShoulder.current!.rotation.x = -0.3
        rElbow.current!.rotation.x = -0.3 - (1 - Math.cos(t * 1.6)) * 0.8
      }
      if (action === 'armsForward') {
        // 両腕を前に伸ばしたまま保つ（姿勢のふるえを見る）
        lShoulder.current!.rotation.x = -1.45
        rShoulder.current!.rotation.x = -1.45
        lElbow.current!.rotation.x = 0
        rElbow.current!.rotation.x = 0
      }
      if (action === 'kneeReflex') {
        // 左右の膝を交互に軽く跳ねさせる（左右で同じ大きさ）
        const cycle = 1.6
        const phase = t % cycle
        const kick = phase < 0.35 ? Math.sin((phase / 0.35) * Math.PI) * 0.4 : 0
        const knee = Math.floor(t / cycle) % 2 === 0 ? rKnee : lKnee
        knee.current!.rotation.x = HALF_PI - kick
      }
    }

    // 右手のふるえ（見た目のための仮の速さと幅）
    // 腕を前に伸ばす診察では、両手が細かく速くふるえる
    const both = action === 'armsForward'
    const hz = both ? 8 : 5
    const amp = both ? 0.09 : 0.12
    rHand.current!.rotation.z = tremor ? Math.sin(t * 2 * Math.PI * hz) * amp : 0
    if (lHand.current) lHand.current.rotation.z = tremor && both ? Math.sin(t * 2 * Math.PI * hz + 1.3) * amp : 0
  })

  const primitiveBody = (
      <group ref={body}>
        {/* 上半身（前かがみの角度を付けるため腰を支点にする） */}
        <group ref={upper} position={[0, 0.88, 0]}>
          <group position={[0, -0.88, 0]}>
            {/* 胴体 */}
            <Torso h={0.58} w={0.42} d={0.29} color={look.shirt} waist={0.86} position={[0, 1.2, 0]} />
            {/* 首と頭 */}
            <mesh position={[0, 1.51, 0]} castShadow>
              <cylinderGeometry args={[0.041, 0.045, 0.08, 20]} />
              <meshStandardMaterial color={look.skin} />
            </mesh>
            <group position={[0, 1.632, 0]}>
              <Face r={0.13} expression="neutral" face={face} skin={look.skin} brow={look.hair === GRAY_HAIR ? '#a9a9a9' : '#4a3a30'} />
              <Hair r={0.13} color={look.hair} kind={look.hair === GRAY_HAIR ? 'thinning' : female ? 'bun' : 'short'} />
            </group>
            <Arm x={-0.192} look={look} shoulderRef={lShoulder} elbowRef={lElbow} handRef={lHand} />
            <Arm x={0.192} look={look} shoulderRef={rShoulder} elbowRef={rElbow} handRef={rHand} />
          </group>
        </group>
        {/* 腰 */}
        <mesh position={[0, 0.9, 0]} scale={[0.38, 0.3, 0.27]} castShadow>
          <sphereGeometry args={[0.5, 24, 16]} />
          <meshStandardMaterial color={look.pants} roughness={0.85} />
        </mesh>
        <Leg x={-0.1} look={look} hipRef={lHip} kneeRef={lKnee} />
        <Leg x={0.1} look={look} hipRef={rHip} kneeRef={rKnee} />
      </group>
  )

  return (
    <group ref={root} scale={look.scale}>
      {asset ? (
        // 読み込み中は手作りの人形を出しておく
        <Suspense fallback={primitiveBody}>
          <group ref={assetSit}>
            <Human
              ref={human}
              role="patient"
              female={female}
              height={ASSET_HEIGHT}
              colors={{ shirt: look.shirt, pants: look.pants, hair: look.hair, skin: look.skin }}
              afterMixer={afterMixer}
              anim="idle"
            />
          </group>
        </Suspense>
      ) : (
        primitiveBody
      )}
    </group>
  )
}

type Ref = React.RefObject<Group | null>

function Arm({ x, look, shoulderRef, elbowRef, handRef }: { x: number; look: Look; shoulderRef: Ref; elbowRef: Ref; handRef?: Ref }) {
  // 長そでのシャツ。肩 → 上腕 → ひじ → 前腕 → 手（ふるえは手首の handRef、肘の動きは elbowRef）
  return (
    <JointedArm
      side={x > 0 ? 1 : -1}
      sleeve={look.shirt}
      skin={look.skin}
      longSleeve
      r={0.047}
      upperLen={0.28}
      foreLen={0.24}
      position={[x, 1.405, 0]}
      shoulderRef={shoulderRef}
      elbowRef={elbowRef}
      handRef={handRef}
    />
  )
}

function Leg({ x, look, hipRef, kneeRef }: { x: number; look: Look; hipRef: Ref; kneeRef: Ref }) {
  // 股関節 → もも → ひざ（ふくらみ）→ すね → 足首 → くつ。ひざの group が kneeRef（膝蓋腱反射・座ったときの曲げ）
  return (
    <group ref={hipRef} position={[x, 0.85, 0]}>
      {/* もも：前後にも厚みを持たせ、ひざへ向かって細くなる */}
      <Limb length={0.42} top={0.094} bottom={0.07} color={look.pants} bulge={0.007} at={0.3} />
      <group ref={kneeRef} position={[0, -0.42, 0]}>
        {/* ひざ：少し前に出た小さなふくらみ */}
        <mesh position={[0, 0.005, 0.012]} scale={[1, 1.1, 1]} castShadow>
          <sphereGeometry args={[0.068, 20, 14]} />
          <meshStandardMaterial color={look.pants} roughness={0.85} />
        </mesh>
        {/* すね：ふくらはぎがややふくらみ、足首へ細くなる */}
        <Limb length={0.37} top={0.068} bottom={0.05} color={look.pants} bulge={0.008} at={0.3} />
        <Shoe position={[0, -0.4, 0.05]} size={[0.1, 0.07, 0.25]} color="#5a4332" />
      </group>
    </group>
  )
}
