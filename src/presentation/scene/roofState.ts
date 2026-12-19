import { create } from 'zustand'

/** 屋根を開けているか（「全体を見る」のときだけ効く。医師の目線では、いつも屋根がある） */
type RoofState = {
  open: boolean
  /** 全体を見るへ最初に切り替えたとき、自動で開けた（1回だけ） */
  autoOpened: boolean
  toggle: () => void
  autoOpen: () => void
}

export const useRoof = create<RoofState>((set, get) => ({
  open: false,
  autoOpened: false,
  toggle: () => set((s) => ({ open: !s.open })),
  autoOpen: () => {
    if (!get().autoOpened) set({ open: true, autoOpened: true })
  },
}))

if (import.meta.env.DEV) (window as unknown as { __roof: typeof useRoof }).__roof = useRoof
