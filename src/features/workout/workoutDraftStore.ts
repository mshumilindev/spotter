import { create } from 'zustand'

type WorkoutDraftState = {
  actualReps: number
  actualLoad: number
  rpe: number
  userOverride: boolean
  overrideReason: string
  setActualReps: (actualReps: number) => void
  setActualLoad: (actualLoad: number) => void
  setRpe: (rpe: number) => void
  setUserOverride: (userOverride: boolean) => void
  setOverrideReason: (overrideReason: string) => void
  resetSetDraft: () => void
}

export const useWorkoutDraftStore = create<WorkoutDraftState>((set) => ({
  actualReps: 8,
  actualLoad: 0,
  rpe: 8,
  userOverride: false,
  overrideReason: '',
  setActualReps: (actualReps) => set({ actualReps }),
  setActualLoad: (actualLoad) => set({ actualLoad }),
  setRpe: (rpe) => set({ rpe }),
  setUserOverride: (userOverride) => set({ userOverride }),
  setOverrideReason: (overrideReason) => set({ overrideReason }),
  resetSetDraft: () => set({ actualReps: 8, actualLoad: 0, rpe: 8, userOverride: false, overrideReason: '' }),
}))
