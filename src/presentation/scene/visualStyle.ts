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

/** 素材の見た目は「怖い」ので既定では使わない。URL に ?assets=1 を付けた開発中だけ切り替えられる */
export const ASSETS_ENABLED = (() => {
  try {
    return import.meta.env.DEV && new URLSearchParams(location.search).get('assets') === '1'
  } catch {
    return false
  }
})()

export const useVisualStyle = create<VisualStyleState>()(
  persist(
    (set) => ({
      style: 'primitive',
      setStyle: (style) => set({ style }),
    }),
    {
      name: 'clinic-sim-visual-style',
      // 保存してあった 'assets' は、?assets=1 のとき以外は無視して 'primitive' にする
      merge: (saved, current) => ({
        ...current,
        style: ASSETS_ENABLED && (saved as { style?: VisualStyle } | undefined)?.style === 'assets' ? 'assets' : 'primitive',
      }),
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
