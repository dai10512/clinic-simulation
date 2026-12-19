import { useState } from 'react'
import { Html } from '@react-three/drei'
import { DOCTOR_SEAT, useDoctor } from './doctorState'

/**
 * 医師の椅子の「座れる場所」。立っているときだけ反応する。
 * カーソルを当てると椅子のまわりが光り、指のカーソルと「ダブルクリックで座る」の札が出る。
 */
export function SeatSpot() {
  const seated = useDoctor((s) => s.seated)
  const sit = useDoctor((s) => s.sit)
  const [hover, setHover] = useState(false)
  if (seated) return null
  const leave = () => {
    setHover(false)
    document.body.style.cursor = ''
  }
  return (
    <group position={[DOCTOR_SEAT.x, 0, DOCTOR_SEAT.z]}>
      {/* 当たり判定の見えない箱（椅子をおおう大きさ） */}
      <mesh
        position={[0, 0.5, 0]}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={leave}
        onDoubleClick={(e) => {
          e.stopPropagation()
          leave()
          sit()
        }}
      >
        <boxGeometry args={[0.6, 1, 0.6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* 床の輪：いつもうっすら、カーソルを当てると明るく */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 0.45, 40]} />
        <meshBasicMaterial color={hover ? '#4fd1a0' : '#6fc3a0'} transparent opacity={hover ? 0.95 : 0.35} />
      </mesh>
      {hover && (
        <Html position={[0, 1.05, 0]} center zIndexRange={[10, 0]}>
          <div className="seat-label">ダブルクリックで座る</div>
        </Html>
      )}
    </group>
  )
}
