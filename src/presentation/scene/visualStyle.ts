import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * 見た目の切り替え。'assets' = 無料素材（glb）、'primitive' = 箱とカプセルの手作り。
 * 統合するまでは 'primitive' が既定。選んだ値は localStorage に残す。
 */
export type VisualStyle = 'assets' | 'primitive'

type VisualStyleState = {
  style: VisualStyle
  setStyle: (style: VisualStyle) => void
}

export const useVisualStyle = create<VisualStyleState>()(
  persist(
    (set) => ({
      style: 'primitive',
      setStyle: (style) => set({ style }),
    }),
    {
      name: 'clinic-sim-visual-style',
      // localStorage が使えない環境（プライベートウィンドウなど）でも落とさない
      storage: {
        getItem: (key) => {
          try {
            const raw = localStorage.getItem(key)
            return raw ? JSON.parse(raw) : null
          } catch {
            return null
          }
        },
        setItem: (key, value) => {
          try {
            localStorage.setItem(key, JSON.stringify(value))
          } catch {
            /* 何もしない */
          }
        },
        removeItem: (key) => {
          try {
            localStorage.removeItem(key)
          } catch {
            /* 何もしない */
          }
        },
      },
    },
  ),
)
