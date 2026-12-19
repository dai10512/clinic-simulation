import { useMemo, useState, type ReactNode } from 'react'
import { BoxGeometry, EdgesGeometry } from 'three'

/** 目印の緑（椅子の輪と同じ）。カーソルを当てると明るくなる */
const OUTLINE = '#6fc3a0'
const OUTLINE_HOVER = '#4fd1a0'

/** クリックできる範囲を囲む緑の枠。ふだんはうっすら、カーソルを当てると濃く太く見える */
function Outline({ size, hover }: { size: [number, number, number]; hover: boolean }) {
  const edges = useMemo(() => {
    const box = new BoxGeometry(...size)
    const e = new EdgesGeometry(box)
    box.dispose()
    return e
  }, [size])
  const material = {
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  }
  return (
    <>
      <lineSegments geometry={edges} renderOrder={5}>
        <lineBasicMaterial {...material} color={hover ? OUTLINE_HOVER : OUTLINE} opacity={hover ? 0.95 : 0.35} />
      </lineSegments>
      {hover && (
        <>
          {/* 線は太くできないので、少し大きい枠を重ねて太く見せる。中もごくうっすら塗る */}
          <lineSegments geometry={edges} scale={1.02} renderOrder={5}>
            <lineBasicMaterial {...material} color={OUTLINE_HOVER} opacity={0.9} />
          </lineSegments>
          <mesh renderOrder={4}>
            <boxGeometry args={size} />
            <meshBasicMaterial {...material} color={OUTLINE_HOVER} opacity={0.12} />
          </mesh>
        </>
      )}
    </>
  )
}

/**
 * クリックできる場所。範囲（size）を緑の枠で示し、カーソルを当てると濃くなって指のカーソルになる。
 * 文字の札は出さない。ドラッグで見回したあとの指の離しでは反応しない。
 * 枠は物にぴったり合う大きさにする。
 */
export function Hotspot({
  position,
  size,
  onActivate,
  marker = 'auto',
  children,
}: {
  position: [number, number, number]
  size: [number, number, number]
  onActivate: () => void
  /** 枠を出すか。'none' なら出さない（自分で目印を描くとき） */
  marker?: 'auto' | 'none'
  /** 使われていない（札はやめた）。呼び出し側が残していてもエラーにならないよう受けるだけ */
  label?: string
  labelY?: number
  /** カーソルを当てているかで見た目を変えたいときに使う */
  children?: (hover: boolean) => ReactNode
}) {
  const [hover, setHover] = useState(false)
  const leave = () => {
    setHover(false)
    document.body.style.cursor = ''
  }
  return (
    <group position={position}>
      <group position={[0, size[1] / 2, 0]}>
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation()
            setHover(true)
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={leave}
          onClick={(e) => {
            // 見回すためのドラッグ（数ピクセル以上動いた）では反応しない
            if (e.delta > 4) return
            e.stopPropagation()
            leave()
            onActivate()
          }}
        >
          <boxGeometry args={size} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {marker === 'auto' && <Outline size={size} hover={hover} />}
      </group>
      {children?.(hover)}
    </group>
  )
}
