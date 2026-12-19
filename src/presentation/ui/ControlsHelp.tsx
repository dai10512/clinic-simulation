import type { ViewMode } from '../scene/ClinicScene'
import { useDoctor } from '../scene/doctorState'

/** 画面の右下に、いまの状態で使える操作を常に出す */
export function ControlsHelp({ view }: { view: ViewMode }) {
  const seated = useDoctor((s) => s.seated)

  const rows: [string, string][] =
    view === 'overview'
      ? [
          ['ドラッグ', '部屋を回して見る'],
          ['ホイール', '拡大・縮小'],
        ]
      : seated
        ? [
            ['ドラッグ', '見回す（下を見ると自分の膝と手）'],
            ['E / スペース', '立ち上がる'],
          ]
        : [
            ['ドラッグ', '見回す'],
            ['W A S D / 矢印', '歩く（前・左・後ろ・右）'],
            ['椅子をダブルクリック', '自分の席に座る（緑の輪の椅子）'],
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
    </aside>
  )
}
