import { create } from 'zustand'
import { BODY_RADIUS, OBSTACLES, canMoveTo } from './layout'

/**
 * 医師（プレイヤー）の状態。見た目と操作だけに使うので presentation 層に置く。
 * 座っているか（画面の表示が変わる）は zustand で持ち、位置と向きは毎フレーム変わるので
 * 再描画させないように、ただのオブジェクトで持つ。
 */
export const useDoctor = create<{ seated: boolean; sit: () => void; stand: () => void }>((set) => ({
  // 始めは椅子に座っている
  seated: true,
  // 座ったら椅子へ移り、患者のほうを向く
  sit: () => {
    Object.assign(doctorBody, DOCTOR_SEAT)
    set({ seated: true })
  },
  // 椅子の近くの、立てる場所に立つ（右・左・前・後ろの順（前は患者の椅子にふさがれやすい）に、障害物や壁にめり込まない場所を選ぶ）
  stand: () => {
    const f = DOCTOR_SEAT.facing
    const fx = Math.sin(f)
    const fz = Math.cos(f)
    const spots = [
      [fz, -fx],
      [-fz, fx],
      [fx, fz],
      [-fx, -fz],
    ]
    for (const dist of [0.55, 0.8]) {
      for (const [dx, dz] of spots) {
        const x = DOCTOR_SEAT.x + dx * dist
        const z = DOCTOR_SEAT.z + dz * dist
        const clear = OBSTACLES.every(
          (o) => Math.abs(x - o.x) >= o.w / 2 + BODY_RADIUS || Math.abs(z - o.z) >= o.d / 2 + BODY_RADIUS,
        )
        if (clear && canMoveTo(x, z, x, z, true)) {
          doctorBody.x = x
          doctorBody.z = z
          usePc.setState({ open: false })
          set({ seated: false })
          return
        }
      }
    }
    doctorBody.x = DOCTOR_SEAT.x + fx * 0.55
    doctorBody.z = DOCTOR_SEAT.z + fz * 0.55
    usePc.setState({ open: false })
    set({ seated: false })
  },
}))

/** 机のパソコンを使っているか（画面にズームして、カルテを書く） */
export const usePc = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))

/** 診察室のドアが開いているか（クリックで開け閉め） */
export const useDoor = create<{ open: boolean; toggle: () => void }>((set) => ({
  open: false,
  toggle: () => set((s) => ({ open: !s.open })),
}))

/** 医師の椅子：位置と、座ったときに向く角度（患者のほう） */
export const DOCTOR_SEAT = { x: -1.7, z: -0.6, facing: 0 }

/** 医師の体の位置（床の上の x・z）と、体の向き（ローカルの +z が正面になる回転）。始めは椅子に座って、患者のほうを向く */
export const doctorBody = { ...DOCTOR_SEAT }

export const EYE_STANDING = 1.6
export const EYE_SEATED = 1.2

// 開発中だけ、画面の確認用スクリプトから座る・立つを呼べるようにする
if (import.meta.env.DEV) (window as unknown as { __doctor: typeof useDoctor }).__doctor = useDoctor
if (import.meta.env.DEV) (window as unknown as { __doctorBody: typeof doctorBody }).__doctorBody = doctorBody
if (import.meta.env.DEV) (window as unknown as { __pc: typeof usePc }).__pc = usePc
