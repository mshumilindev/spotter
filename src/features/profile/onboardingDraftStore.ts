import { create } from 'zustand'
import type { ProfileCore, ProfilePreferences } from '../../domain/models'

type OnboardingDraftState = {
  coreDraft: ProfileCore | null
  preferencesDraft: ProfilePreferences | null
  coreSourceKey: string | null
  preferencesSourceKey: string | null
  setCoreDraft: (draft: ProfileCore, sourceKey?: string) => void
  patchCoreDraft: (patch: Partial<ProfileCore>) => void
  setPreferencesDraft: (draft: ProfilePreferences, sourceKey?: string) => void
  patchPreferencesDraft: (patch: Partial<ProfilePreferences>) => void
}

export const useOnboardingDraftStore = create<OnboardingDraftState>((set) => ({
  coreDraft: null,
  preferencesDraft: null,
  coreSourceKey: null,
  preferencesSourceKey: null,
  setCoreDraft: (draft, sourceKey) =>
    set({ coreDraft: draft, coreSourceKey: sourceKey ?? JSON.stringify(draft) }),
  patchCoreDraft: (patch) =>
    set((state) => ({
      coreDraft: state.coreDraft ? { ...state.coreDraft, ...patch } : state.coreDraft,
    })),
  setPreferencesDraft: (draft, sourceKey) =>
    set({ preferencesDraft: draft, preferencesSourceKey: sourceKey ?? JSON.stringify(draft) }),
  patchPreferencesDraft: (patch) =>
    set((state) => ({
      preferencesDraft: state.preferencesDraft
        ? { ...state.preferencesDraft, ...patch }
        : state.preferencesDraft,
    })),
}))
