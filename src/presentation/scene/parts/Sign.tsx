import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

/** 文字の入った札。文字はブラウザの canvas で描くので、外からフォントを読み込まない */
export function Sign({
  text,
  position,
  rotationY = 0,
  width = 0.6,
  height = 0.18,
  bg = '#2f6f55',
  fg = '#ffffff',
}: {
  text: string
  position: [number, number, number]
  rotationY?: number
  width?: number
  height?: number
  bg?: string
  fg?: string
}) {
  const texture = useMemo(() => {
    const scale = 256
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = fg
    ctx.font = `bold ${Math.round(canvas.height * 0.6)}px 'Hiragino Sans', 'Noto Sans JP', sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2)
    const t = new CanvasTexture(canvas)
    t.colorSpace = SRGBColorSpace
    return t
  }, [text, width, height, bg, fg])
  // 文字や色が変わって作り直すとき、古い画像を GPU から外す
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <mesh position={position} rotation={[0, rotationY, 0]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} />
    </mesh>
  )
}
