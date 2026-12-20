import type { ViewMode } from '../scene/ClinicScene'
import { useDoctor, usePc } from '../scene/doctorState'

/** いまの状態で使える操作（サイドバーの「操作方法」の中身） */
export function ControlsHelp({ view }: { view: ViewMode }) {
  const seated = useDoctor((s) => s.seated)
  const pc = usePc((s) => s.open)

  const rows: [string, string][] = pc
    ? [['Esc', 'パソコンを閉じる（画面右上のボタンでも閉じられる）']]
    : view === 'overview'
      ? [
          ['ドラッグ', '部屋を回して見る'],
          ['W A S D / 矢印', '前後・左右に動かす'],
          ['R / F', '上げる・下げる'],
          ['Shift ＋ ドラッグ', '画面に沿って動かす'],
          ['ホイール', '拡大・縮小'],
          ...(seated ? ([['E / スペース', '立ち上がる']] as [string, string][]) : []),
        ]
      : seated
        ? [
            ['ドラッグ', '見回す（下を見ると自分の膝と手）'],
            ['E / スペース', '立ち上がる'],
            ['パソコンをクリック', 'カルテを書く'],
            ['1〜9', '開いている問診・診察の、上から N 番目を選ぶ'],
          ]
        : [
            ['ドラッグ', '見回す'],
            ['W A S D / 矢印', '歩く（前・左・後ろ・右）'],
            ['緑の輪の椅子をクリック', '自分の席に座る'],
            ['ドア', '歩いてぶつかると開く'],
            ['パソコンをクリック', '座ってカルテを書く'],
          ]

  return (
    <div className="controls-help">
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
      {pc && (
        <button type="button" onClick={() => usePc.getState().setOpen(false)}>
          パソコンを閉じる
        </button>
      )}
    </div>
  )
}
