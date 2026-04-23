import { create } from 'zustand'
import type { GymPatterns, GymSetup } from '../../domain/models'

type GymDraftState = {
  setupDraft: GymSetup | null
  patternsDraft: GymPatterns | null
  setupSourceKey: string | null
  patternsSourceKey: string | null
  setSetupDraft: (draft: GymSetup, sourceKey?: string) => void
  patchSetupDraft: (patch: Partial<GymSetup>) => void
  setPatternsDraft: (draft: GymPatterns, sourceKey?: string) => void
  patchPatternsDraft: (patch: Partial<GymPatterns>) => void
}

export const useGymDraftStore = create<GymDraftState>((set) => ({
  setupDraft: null,
  patternsDraft: null,
  setupSourceKey: null,
  patternsSourceKey: null,
  setSetupDraft: (draft, sourceKey) =>
    set({ setupDraft: draft, setupSourceKey: sourceKey ?? JSON.stringify(draft) }),
  patchSetupDraft: (patch) =>
    set((state) => ({
      setupDraft: state.setupDraft ? { ...state.setupDraft, ...patch } : state.setupDraft,
    })),
  setPatternsDraft: (draft, sourceKey) =>
    set({ patternsDraft: draft, patternsSourceKey: sourceKey ?? JSON.stringify(draft) }),
  patchPatternsDraft: (patch) =>
    set((state) => ({
      patternsDraft: state.patternsDraft ? { ...state.patternsDraft, ...patch } : state.patternsDraft,
    })),
}))
