import { ASSETS_ENABLED, useVisualStyle } from '../scene/visualStyle'
import { usePc } from '../scene/doctorState'

/** 画面の右上の小さなスイッチ：「見た目：素材／手作り」。選んだ値は保存される */
export function VisualStyleToggle({ docked = false }: { docked?: boolean } = {}) {
  const style = useVisualStyle((s) => s.style)
  const setStyle = useVisualStyle((s) => s.setStyle)
  const pcOpen = usePc((s) => s.open)
  // パソコンの画面にズームしているときは、閉じるボタンが右上にあるので出さない
  if (!ASSETS_ENABLED || pcOpen) return null
  return (
    <button
      type="button"
      title="3D の見た目を切り替える（素材＝無料の 3D モデル、手作り＝箱とカプセル）"
      onClick={() => setStyle(style === 'assets' ? 'primitive' : 'assets')}
      className={`visual-style-toggle${docked ? ' docked' : ''}`}
    >
      見た目：{style === 'assets' ? '素材' : '手作り'}
    </button>
  )
}
