import { create } from 'zustand'
import type { HabitLog } from '../../domain/models'

type HabitsPageState = {
  draft: HabitLog | null
  snapshot: HabitLog | null
  hasLoaded: boolean
  lastLoadedAt: number | null
  hydrate: (habits: HabitLog) => void
  patchDraft: (patch: Partial<HabitLog>) => void
}

export const useHabitsPageStore = create<HabitsPageState>((set) => ({
  draft: null,
  snapshot: null,
  hasLoaded: false,
  lastLoadedAt: null,
  hydrate: (habits) =>
    set({ draft: habits, snapshot: habits, hasLoaded: true, lastLoadedAt: Date.now() }),
  patchDraft: (patch) => set((state) => ({ draft: state.draft ? { ...state.draft, ...patch } : null })),
}))
