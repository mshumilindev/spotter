import { create } from 'zustand'
import type { SetLog, WorkoutSession } from '../../domain/models'

type WorkoutPageState = {
  activeSession: WorkoutSession | null
  sets: SetLog[]
  sourceKey: string | null
  hasLoaded: boolean
  lastLoadedAt: number | null
  hydrateSession: (session: WorkoutSession | null, sets?: SetLog[]) => void
  setActiveSession: (session: WorkoutSession | null) => void
  appendSet: (set: SetLog) => void
  clearSession: () => void
}

export const useWorkoutPageStore = create<WorkoutPageState>((set) => ({
  activeSession: null,
  sets: [],
  sourceKey: null,
  hasLoaded: false,
  lastLoadedAt: null,
  hydrateSession: (activeSession, sets = []) =>
    set((state) => {
      const sourceKey = `${activeSession?.id ?? 'none'}:${sets.map((set) => set.id).join('|')}`

      if (state.sourceKey === sourceKey && state.hasLoaded) {
        return state
      }

      return { activeSession, sets, sourceKey, hasLoaded: true, lastLoadedAt: Date.now() }
    }),
  setActiveSession: (activeSession) =>
    set((state) => ({ activeSession, sourceKey: `${activeSession?.id ?? 'none'}:${state.sets.map((set) => set.id).join('|')}` })),
  appendSet: (setLog) =>
    set((state) => {
      const sets = [...state.sets.filter((set) => set.id !== setLog.id), setLog]
      return { sets, sourceKey: `${state.activeSession?.id ?? 'none'}:${sets.map((set) => set.id).join('|')}` }
    }),
  clearSession: () => set({ activeSession: null, sets: [], sourceKey: 'none:', hasLoaded: true, lastLoadedAt: Date.now() }),
}))
