import { create } from 'zustand'
import type { HabitLog } from '../../domain/models'

type HabitsDraftState = {
  draft: HabitLog | null
  sourceKey: string | null
  setDraft: (draft: HabitLog, sourceKey?: string) => void
  patchDraft: (patch: Partial<HabitLog>) => void
}

export const useHabitsDraftStore = create<HabitsDraftState>((set) => ({
  draft: null,
  sourceKey: null,
  setDraft: (draft, sourceKey) => set({ draft, sourceKey: sourceKey ?? JSON.stringify(draft) }),
  patchDraft: (patch) =>
    set((state) => ({
      draft: state.draft ? { ...state.draft, ...patch } : state.draft,
    })),
}))
