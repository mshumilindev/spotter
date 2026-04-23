import { create } from 'zustand'
import type { GymPatterns, GymSetup } from '../../domain/models'

type GymPageState = {
  setupDraft: GymSetup | null
  patternsDraft: GymPatterns | null
  setupSnapshot: GymSetup | null
  patternsSnapshot: GymPatterns | null
  hasLoaded: boolean
  lastLoadedAt: number | null
  hydrate: (setup: GymSetup, patterns: GymPatterns) => void
  patchSetupDraft: (patch: Partial<GymSetup>) => void
  patchPatternsDraft: (patch: Partial<GymPatterns>) => void
}

export const useGymPageStore = create<GymPageState>((set) => ({
  setupDraft: null,
  patternsDraft: null,
  setupSnapshot: null,
  patternsSnapshot: null,
  hasLoaded: false,
  lastLoadedAt: null,
  hydrate: (setup, patterns) =>
    set({
      setupDraft: setup,
      patternsDraft: patterns,
      setupSnapshot: setup,
      patternsSnapshot: patterns,
      hasLoaded: true,
      lastLoadedAt: Date.now(),
    }),
  patchSetupDraft: (patch) =>
    set((state) => ({ setupDraft: state.setupDraft ? { ...state.setupDraft, ...patch } : null })),
  patchPatternsDraft: (patch) =>
    set((state) => ({
      patternsDraft: state.patternsDraft ? { ...state.patternsDraft, ...patch } : null,
    })),
}))
