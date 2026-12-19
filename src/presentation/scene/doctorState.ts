import { create } from 'zustand'

/**
 * 医師（プレイヤー）の状態。見た目と操作だけに使うので presentation 層に置く。
 * 座っているか（画面の表示が変わる）は zustand で持ち、位置と向きは毎フレーム変わるので
 * 再描画させないように、ただのオブジェクトで持つ。
 */
export const useDoctor = create<{ seated: boolean; sit: () => void; stand: () => void }>((set) => ({
  seated: false,
  // 座ったら椅子へ移り、患者のほうを向く
  sit: () => {
    Object.assign(doctorBody, DOCTOR_SEAT)
    set({ seated: true })
  },
  // 椅子の少し前（患者寄り）に立つ
  stand: () => {
    doctorBody.x = DOCTOR_SEAT.x + Math.sin(DOCTOR_SEAT.facing) * 0.55
    doctorBody.z = DOCTOR_SEAT.z + Math.cos(DOCTOR_SEAT.facing) * 0.55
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
export const DOCTOR_SEAT = { x: -0.6, z: -0.3, facing: Math.PI / 4 }

/** 医師の体の位置（床の上の x・z）と、体の向き（ローカルの +z が正面になる回転）。始めは診察室の手前側に立ち、ドアのほうを向く */
export const doctorBody = { x: -0.2, z: 1.5, facing: -1.0 }

export const EYE_STANDING = 1.6
export const EYE_SEATED = 1.2

// 開発中だけ、画面の確認用スクリプトから座る・立つを呼べるようにする
if (import.meta.env.DEV) (window as unknown as { __doctor: typeof useDoctor }).__doctor = useDoctor
if (import.meta.env.DEV) (window as unknown as { __doctorBody: typeof doctorBody }).__doctorBody = doctorBody
if (import.meta.env.DEV) (window as unknown as { __pc: typeof usePc }).__pc = usePc
