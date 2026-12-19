import { useDoor } from './doctorState'

/** 診察室のドアを開ける（ドアの持ち方が変わったら、ここだけ直す） */
export function openExamDoor() {
  useDoor.setState({ open: true })
}
