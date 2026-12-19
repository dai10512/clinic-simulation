import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { DOCTOR_SEAT, EYE_SEATED, EYE_STANDING, doctorBody, useDoctor } from './doctorState'

/** 一人称の視野（人の目に近づけて、全体を見るときより広くする） */
const FOV = 70
const MAX_PITCH = Math.PI * 0.42
const SENSITIVITY = 0.004
/** 歩く速さ（m/秒） */
const SPEED = 1.4
/** 体の半径。壁や家具とこれだけ離す */
const RADIUS = 0.25

/** 通れない場所（床の上の箱：中心 x・z と幅・奥行き） */
const OBSTACLES = [
  { x: -0.6, z: -1.2, w: 1.4, d: 0.7 }, // 机
  { x: -2.2, z: -1.2, w: 0.8, d: 1.9 }, // 診察用ベッド
  { x: 0.9, z: 0.6, w: 0.5, d: 0.5 }, // 患者の椅子
  { x: -0.6, z: -0.3, w: 0.5, d: 0.5 }, // 医師の椅子
  { x: -1.75, z: 0.75, w: 0.4, d: 0.4 }, // 看護師
  { x: 1.6, z: -2.25, w: 0.7, d: 0.45 }, // 流し
  { x: -2.62, z: 1.0, w: 0.36, d: 1.0 }, // 書類棚
  { x: -2.3, z: 0.0, w: 0.5, d: 0.4 }, // 備品ワゴン
  { x: 2.65, z: 2.15, w: 0.4, d: 0.4 }, // 観葉植物
]
const ROOM_HALF_W = 3 - RADIUS
const ROOM_HALF_D = 2.5 - RADIUS

function inside(o: (typeof OBSTACLES)[number], x: number, z: number) {
  return Math.abs(x - o.x) < o.w / 2 + RADIUS && Math.abs(z - o.z) < o.d / 2 + RADIUS
}

/** 動いた先に入れるか。いま中にいる障害物（座っていた椅子など）からは、出る向きに動ける */
function canMoveTo(fromX: number, fromZ: number, x: number, z: number) {
  if (Math.abs(x) > ROOM_HALF_W || Math.abs(z) > ROOM_HALF_D) return false
  return OBSTACLES.every((o) => inside(o, fromX, fromZ) || !inside(o, x, z))
}

/**
 * 一人称の視点：自分（医師の目）が中心で、ドラッグで見回し、WASD・矢印キーで歩く。
 * 座っているあいだは歩かず、椅子の上の目の高さに移る。
 */
export function DoctorView() {
  const { camera, gl } = useThree()
  const seated = useDoctor((s) => s.seated)
  const look = useRef({ yaw: doctorBody.facing - Math.PI, pitch: -0.15 })
  const keys = useRef(new Set<string>())
  const eyeY = useRef(seated ? EYE_SEATED : EYE_STANDING)

  // 座ったら患者のほうを、少し下向きに見る（自分の膝と手が画面の下に入る）
  useEffect(() => {
    if (seated) look.current = { yaw: DOCTOR_SEAT.facing - Math.PI, pitch: -0.42 }
  }, [seated])

  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = FOV
      camera.updateProjectionMatrix()
    }
    const el = gl.domElement
    let dragging = false
    let lastX = 0
    let lastY = 0
    const down = (ev: PointerEvent) => {
      dragging = true
      lastX = ev.clientX
      lastY = ev.clientY
    }
    const move = (ev: PointerEvent) => {
      if (!dragging) return
      // ドラッグした向きに景色がついてくる（地図アプリと同じ感覚）
      look.current.yaw += (ev.clientX - lastX) * SENSITIVITY
      look.current.pitch = Math.max(
        -MAX_PITCH,
        Math.min(MAX_PITCH, look.current.pitch + (ev.clientY - lastY) * SENSITIVITY),
      )
      lastX = ev.clientX
      lastY = ev.clientY
    }
    const up = () => {
      dragging = false
    }
    const keyDown = (ev: KeyboardEvent) => {
      // 日本語入力がオンでも効くよう、文字ではなくキーの位置（code）で見る
      keys.current.add(ev.code)
      // E（またはスペース）で立ち上がる
      const standKey = ev.code === 'KeyE' || ev.key.toLowerCase() === 'e' || ev.code === 'Space'
      if (standKey && useDoctor.getState().seated) {
        ev.preventDefault()
        useDoctor.getState().stand()
      }
    }
    const keyUp = (ev: KeyboardEvent) => keys.current.delete(ev.code)
    const blur = () => keys.current.clear()
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', blur)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', blur)
    }
  }, [camera, gl])

  useFrame((_, delta) => {
    const { yaw, pitch } = look.current
    if (!seated) {
      const k = keys.current
      const on = (...codes: string[]) => (codes.some((c) => k.has(c)) ? 1 : 0)
      const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown')
      const r = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft')
      if (f || r) {
        const len = Math.hypot(f, r)
        const step = (SPEED * delta) / len
        // カメラの前は -z。yaw だけ回した向きに進む
        const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) * step
        const dz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) * step
        // 壁ぞいに滑れるよう、x と z を別々に試す
        if (canMoveTo(doctorBody.x, doctorBody.z, doctorBody.x + dx, doctorBody.z)) doctorBody.x += dx
        if (canMoveTo(doctorBody.x, doctorBody.z, doctorBody.x, doctorBody.z + dz)) doctorBody.z += dz
      }
      doctorBody.facing = yaw + Math.PI
    }
    // 立つ・座るで目の高さをなめらかに変える
    const targetY = seated ? EYE_SEATED : EYE_STANDING
    eyeY.current += (targetY - eyeY.current) * Math.min(1, delta * 6)
    camera.position.set(doctorBody.x, eyeY.current, doctorBody.z)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  })

  return null
}
