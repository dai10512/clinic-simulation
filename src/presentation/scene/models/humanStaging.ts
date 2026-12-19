import type { HumanHandle } from './Human'
import type { SeatedAction } from '../Patient'

/**
 * 診察の動きを、アニメーションの上から骨に重ねる（素材の人物用）。
 * mixer が毎フレーム骨を上書きするので、Human の afterMixer（アニメの更新の直後）で呼ぶこと。
 * 手作りの人形の Patient.tsx の動き（振戦 5Hz・肘の曲げ伸ばし・膝の交互の跳ね）と同じ大きさにそろえてある。
 */
export type BoneStaging = {
  t: number
  /** 座りきっているとき true。座っているときだけ腕・膝の診察の動きを重ねる */
  seated: boolean
  tremor: boolean
  action: SeatedAction
  /** 前かがみ（rad）。すり足で使う */
  lean: number
}

export function applyBoneStaging(h: HumanHandle, s: BoneStaging) {
  if (s.lean) h.bone('Torso')?.rotateX(s.lean)

  if (s.tremor) {
    // 右手のふるえ（5Hz）
    h.rightHand?.rotateZ(Math.sin(s.t * 2 * Math.PI * 5) * 0.25)
    h.rightHand?.rotateX(Math.sin(s.t * 2 * Math.PI * 5 + 1) * 0.15)
  }

  if (!s.seated) return

  if (s.action === 'armFlex') {
    // 右の肘をゆっくり曲げ伸ばし
    const bend = (1 - Math.cos(s.t * 1.6)) * 0.55
    h.bone('LowerArm.R')?.rotateX(-bend)
    h.bone('UpperArm.R')?.rotateX(-0.15)
  }

  if (s.action === 'kneeReflex') {
    // 左右の膝を交互に軽く跳ねさせる
    const cycle = 1.6
    const phase = s.t % cycle
    const kick = phase < 0.35 ? Math.sin((phase / 0.35) * Math.PI) * 0.5 : 0
    const knee = Math.floor(s.t / cycle) % 2 === 0 ? h.rightKnee : h.leftKnee
    knee?.rotateX(kick)
  }
}
