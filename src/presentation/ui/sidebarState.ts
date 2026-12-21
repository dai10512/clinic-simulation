import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import type { Phase } from '../../application/gameStore'

type SidebarPreferences = {
  byPhase: Partial<Record<Phase, boolean>>
  reviewTarget: { step: number; itemId?: string } | null
  revealReview: (step: number, itemId?: string) => void
  clearReview: () => void
  setCollapsed: (phase: Phase, collapsed: boolean) => void
}

export const useSidebarPreferences = create<SidebarPreferences>((set) => ({
  byPhase: {},
  reviewTarget: null,
  revealReview: (step, itemId) => set({ reviewTarget: { step, itemId } }),
  clearReview: () => set((state) => state.reviewTarget ? { reviewTarget: null } : state),
  setCollapsed: (phase, collapsed) => set((state) => ({
    byPhase: { ...state.byPhase, [phase]: collapsed },
    reviewTarget: phase === 'result' && collapsed ? null : state.reviewTarget,
  })),
}))

const compactQuery = '(max-width: 899px)'
const readCompact = () => window.matchMedia(compactQuery).matches

function subscribeToCompact(onChange: () => void) {
  const media = window.matchMedia(compactQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function useSidebarCollapsed(phase: Phase) {
  const compact = useSyncExternalStore(subscribeToCompact, readCompact)
  const preferred = useSidebarPreferences((state) => state.byPhase[phase])
  const reviewingItem = useSidebarPreferences((state) => phase === 'result' && state.reviewTarget !== null)
  return !reviewingItem && (preferred ?? (compact && phase !== 'room'))
}
