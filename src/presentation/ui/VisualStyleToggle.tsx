import { ASSETS_ENABLED, useVisualStyle } from '../scene/visualStyle'
import { usePc } from '../scene/doctorState'

/** 画面の右上の小さなスイッチ：「見た目：素材／手作り」。選んだ値は保存される */
export function VisualStyleToggle() {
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
      style={{
        position: 'absolute',
        top: 16,
        right: 16,
        zIndex: 50,
        font: 'inherit',
        fontSize: 13,
        padding: '6px 12px',
        borderRadius: 999,
        border: '1px solid rgba(0,0,0,0.2)',
        background: 'rgba(255,255,255,0.92)',
        color: '#222',
        cursor: 'pointer',
      }}
    >
      見た目：{style === 'assets' ? '素材' : '手作り'}
    </button>
  )
}
