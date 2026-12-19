import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { DOCTOR_SEAT, EYE_SEATED, EYE_STANDING, doctorBody, useDoctor, useDoor, usePc } from './doctorState'
import { PC_YAW, pcEyeFor } from './pcLayout'
import { canMoveTo, doorAt } from './layout'

/** 一人称の視野（人の目に近づけて、全体を見るときより広くする） */
const FOV = 70
/** 見上げ・見下ろしの限界（真上・真下までは回さない） */
const MAX_PITCH = Math.PI * 0.42
/** 座っているときの、はじめの目線の下向き（患者と看護師の顔が切れない程度） */
const SEATED_PITCH = -0.2
const WALK_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const SENSITIVITY = 0.004
/** 歩く速さ（m/秒） */
const SPEED = 1.4
/** 座る・立つときに、目の位置と向きをなめらかに動かす時間（秒）と速さ */
const TRANSITION_TIME = 0.7
const TRANSITION_RATE = 8
/** タブが裏に回ったあとなどで delta が大きくなっても、壁を飛び越えないよう上限を付ける（秒） */
const MAX_DELTA = 0.1

/** 角度の差を -π〜π に直す */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * 一人称の視点：自分（医師の目）が中心で、ドラッグで見回し、WASD・矢印キーで歩く。
 * 座っているあいだは歩かず、椅子の上の目の高さに移る。
 * 立ち上がる（E・スペース）キーは、全体を見ているときも効くよう SeatSpot 側で受ける。
 */
export function DoctorView() {
  const { camera, gl, size } = useThree()
  const seated = useDoctor((s) => s.seated)
  const pc = usePc((s) => s.open)
  const look = useRef({ yaw: doctorBody.facing - Math.PI, pitch: -0.15 })
  const keys = useRef(new Set<string>())
  const eyeY = useRef(seated ? EYE_SEATED : EYE_STANDING)
  // 目の x・z。座る・立つの間だけ、体の位置へなめらかに追いつく
  const eyeXZ = useRef({ x: doctorBody.x, z: doctorBody.z })
  // 座る・立つの動きの残り時間と、向きの行き先
  const transition = useRef({ left: 0, yaw: 0, pitch: 0 })
  const mounted = useRef(false)
  const pcMounted = useRef(false)

  useEffect(() => {
    const first = !mounted.current
    mounted.current = true
    if (seated && usePc.getState().open) return // パソコンの画面を見る向きは下の effect が決める
    if (seated) {
      // 座ったら患者のほうを、少し下向きに見る（自分の膝と手が画面の下に入る）
      const target = { yaw: DOCTOR_SEAT.facing - Math.PI, pitch: SEATED_PITCH }
      if (first) look.current = target
      else transition.current = { left: TRANSITION_TIME, ...target }
    } else if (first) {
      look.current.yaw = doctorBody.facing - Math.PI
    } else {
      // 立ったら、見ていた向きのまま目線だけ正面（少し下）に戻す
      transition.current = {
        left: TRANSITION_TIME,
        yaw: look.current.yaw,
        pitch: -0.1,
      }
    }
  }, [seated])

  // パソコンを開くと画面の正面へ、閉じると座った目線へ戻る
  useEffect(() => {
    if (!useDoctor.getState().seated) return
    const target = pc ? { yaw: PC_YAW, pitch: 0 } : { yaw: DOCTOR_SEAT.facing - Math.PI, pitch: SEATED_PITCH }
    const first = !pcMounted.current
    pcMounted.current = true
    if (first) {
      // 初めから開いているとき（全体表示から戻ったなど）は、動かさずにそのまま
      look.current = target
    } else {
      transition.current = { left: TRANSITION_TIME, ...target }
    }
  }, [pc])

  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = FOV
      // 椅子や机のすぐそばでも、手前の面が欠けて見えないようにする
      camera.near = 0.05
      camera.updateProjectionMatrix()
    }
    // 開発中だけ、確認用スクリプトからカメラを読めるようにする
    if (import.meta.env.DEV) (window as unknown as { __camera: unknown }).__camera = camera
    const el = gl.domElement
    let dragging = false
    let lastX = 0
    let lastY = 0
    const down = (ev: PointerEvent) => {
      if (ev.button !== 0) return
      dragging = true
      lastX = ev.clientX
      lastY = ev.clientY
    }
    const move = (ev: PointerEvent) => {
      // パソコンの画面を見ているあいだは見回さない
      if (!dragging) return
      // ボタンを離したのに pointerup を取り逃がしたとき（ウィンドウの外で離したなど）は、ドラッグを終わらせる
      if (ev.buttons === 0) {
        dragging = false
        return
      }
      if (usePc.getState().open) return
      // ドラッグした向きに景色がついてくる（地図アプリと同じ感覚）
      const yaw = look.current.yaw + (ev.clientX - lastX) * SENSITIVITY
      if (!Number.isFinite(yaw)) return
      look.current.yaw = yaw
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
      // 座っていて（パソコンを見ていないとき）歩くキーを押したら、自動で立ち上がって歩き出す
      if (
        WALK_KEYS.has(ev.code) &&
        useDoctor.getState().seated &&
        !usePc.getState().open &&
        !ev.ctrlKey &&
        !ev.metaKey &&
        !ev.altKey
      ) {
        const t = ev.target as HTMLElement | null
        if (t && (t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'))
          return
        ev.preventDefault()
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        useDoctor.getState().stand()
      }
    }
    const keyUp = (ev: KeyboardEvent) => keys.current.delete(ev.code)
    const blur = () => {
      keys.current.clear()
      dragging = false
    }
    const hidden = () => {
      if (document.hidden) blur()
    }
    document.addEventListener('visibilitychange', hidden)
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', blur)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [camera, gl])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, MAX_DELTA)
    const tr = transition.current
    const k = Math.min(1, delta * TRANSITION_RATE)
    if (tr.left > 0) {
      tr.left -= delta
      look.current.yaw += wrap(tr.yaw - look.current.yaw) * k
      look.current.pitch += (tr.pitch - look.current.pitch) * k
    }
    // 万一 NaN になっても、向きが戻せなくならないよう立て直す
    if (!Number.isFinite(look.current.yaw)) look.current.yaw = doctorBody.facing - Math.PI
    if (!Number.isFinite(look.current.pitch)) look.current.pitch = -0.1
    const { yaw, pitch } = look.current
    if (!seated) {
      const keySet = keys.current
      const on = (...codes: string[]) => (codes.some((c) => keySet.has(c)) ? 1 : 0)
      const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown')
      const r = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft')
      if (f || r) {
        const len = Math.hypot(f, r)
        const step = (SPEED * delta) / len
        // カメラの前は -z。yaw だけ回した向きに進む
        const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) * step
        const dz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) * step
        // 壁ぞいに滑れるよう、x と z を別々に試す
        const door = useDoor.getState().open
        const tryMove = (nx: number, nz: number) => {
          if (canMoveTo(doctorBody.x, doctorBody.z, nx, nz, door)) {
            doctorBody.x = nx
            doctorBody.z = nz
          } else if (!door && doorAt(nx, nz)) {
            // 閉まったドアにぶつかったら、押して開ける（次のフレームから通れる）
            useDoor.setState({ open: true })
          }
        }
        tryMove(doctorBody.x + dx, doctorBody.z)
        tryMove(doctorBody.x, doctorBody.z + dz)
      }
      doctorBody.facing = yaw + Math.PI
    }
    // 立つ・座るで、目の高さと位置をなめらかに変える。歩いているときは体にぴったりついていく
    const pcEye = pcEyeFor(size.width, size.height)
    const targetY = pc ? pcEye.y : seated ? EYE_SEATED : EYE_STANDING
    const targetX = pc ? pcEye.x : doctorBody.x
    const targetZ = pc ? pcEye.z : doctorBody.z
    eyeY.current += (targetY - eyeY.current) * k
    const eye = eyeXZ.current
    if (tr.left > 0) {
      eye.x += (targetX - eye.x) * k
      eye.z += (targetZ - eye.z) * k
    } else {
      eye.x = targetX
      eye.z = targetZ
    }
    camera.position.set(eye.x, eyeY.current, eye.z)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  })

  return null
}
