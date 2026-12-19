import { create } from 'zustand'

/**
 * 患者が診察室の椅子に座っているか（UI が読む）。診察室まで歩いてきて座り終えたときだけ true。
 * 入ってくる途中・立っている間（歩行の診察）・帰る途中・待合では false。
 */
export const usePatientPresence = create<{ seated: boolean }>(() => ({ seated: false }))
