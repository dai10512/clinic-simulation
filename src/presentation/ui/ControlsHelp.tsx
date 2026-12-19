import type { ViewMode } from '../scene/ClinicScene'
import { useDoctor, usePc } from '../scene/doctorState'

/** 画面の右下に、いまの状態で使える操作を常に出す */
export function ControlsHelp({ view }: { view: ViewMode }) {
  const seated = useDoctor((s) => s.seated)
  const pc = usePc((s) => s.open)

  const rows: [string, string][] = pc
    ? [['Esc', 'パソコンを閉じる（画面右上のボタンでも閉じられる）']]
    : view === 'overview'
      ? [
          ['ドラッグ', '部屋を回して見る'],
          ['ホイール', '拡大・縮小'],
          ...(seated ? ([['E / スペース', '立ち上がる']] as [string, string][]) : []),
        ]
      : seated
        ? [
            ['ドラッグ', '見回す（下を見ると自分の膝と手）'],
            ['E / スペース', '立ち上がる'],
            ['パソコンをクリック', 'カルテを書く'],
          ]
        : [
            ['ドラッグ', '見回す'],
            ['W A S D / 矢印', '歩く（前・左・後ろ・右）'],
            ['緑の輪の椅子をクリック', '自分の席に座る'],
            ['ドア', '歩いてぶつかると開く'],
            ['パソコンをクリック', '座ってカルテを書く'],
          ]

  return (
    <aside className="controls-help" aria-label="操作方法">
      <h3>操作方法</h3>
      <dl>
        {rows.map(([key, what]) => (
          <div key={key}>
            <dt>
              <kbd>{key}</kbd>
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
      {/* RoomHud が出ない画面でも、パソコンから必ず戻れるように、ここにも閉じるボタンを置く */}
      {pc && (
        <button type="button" onClick={() => usePc.getState().setOpen(false)}>
          パソコンを閉じる
        </button>
      )}
    </aside>
  )
}
