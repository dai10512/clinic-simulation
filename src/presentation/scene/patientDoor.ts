import { doctorBody, useDoor } from './doctorState'
import { EXAM_DOOR } from './layout'

/** 診察室のドアを開ける（ドアの持ち方が変わったら、ここだけ直す） */
export function openExamDoor() {
  useDoor.setState({ open: true })
}

/** 診察室のドアを閉める（患者が通り抜けたあと）。医師が戸口に立っているときは、閉じ込めないよう開けたままにする */
export function closeExamDoor() {
  const inDoorway = Math.abs(doctorBody.x - EXAM_DOOR.x) < EXAM_DOOR.width / 2 + 0.3 && doctorBody.z > 1.6 && doctorBody.z < 3.4
  if (inDoorway) return
  useDoor.setState({ open: false })
}
