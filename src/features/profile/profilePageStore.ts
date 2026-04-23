import { create } from 'zustand'
import type { ProfileCore, ProfilePreferences } from '../../domain/models'

type ProfilePageState = {
  coreDraft: ProfileCore | null
  preferencesDraft: ProfilePreferences | null
  coreSnapshot: ProfileCore | null
  preferencesSnapshot: ProfilePreferences | null
  hasLoaded: boolean
  lastLoadedAt: number | null
  hydrate: (core: ProfileCore, preferences: ProfilePreferences) => void
  patchCoreDraft: (patch: Partial<ProfileCore>) => void
  patchPreferencesDraft: (patch: Partial<ProfilePreferences>) => void
}

export const useProfilePageStore = create<ProfilePageState>((set) => ({
  coreDraft: null,
  preferencesDraft: null,
  coreSnapshot: null,
  preferencesSnapshot: null,
  hasLoaded: false,
  lastLoadedAt: null,
  hydrate: (core, preferences) =>
    set({
      coreDraft: core,
      preferencesDraft: preferences,
      coreSnapshot: core,
      preferencesSnapshot: preferences,
      hasLoaded: true,
      lastLoadedAt: Date.now(),
    }),
  patchCoreDraft: (patch) =>
    set((state) => ({ coreDraft: state.coreDraft ? { ...state.coreDraft, ...patch } : null })),
  patchPreferencesDraft: (patch) =>
    set((state) => ({
      preferencesDraft: state.preferencesDraft ? { ...state.preferencesDraft, ...patch } : null,
    })),
}))
