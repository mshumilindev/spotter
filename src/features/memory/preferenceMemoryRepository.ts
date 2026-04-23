import { defaultPreferenceMemory } from '../../domain/defaults'
import type { PreferenceMemory, SetLog } from '../../domain/models'
import { getTypedDoc, setTypedDoc } from '../../lib/firestore/doc'
import { preferenceMemoryPath } from '../../lib/firestore/paths'

export const preferenceMemoryRepository = {
  get: (uid: string) => getTypedDoc<PreferenceMemory>(preferenceMemoryPath(uid), defaultPreferenceMemory),
  save: (uid: string, memory: PreferenceMemory) => setTypedDoc(preferenceMemoryPath(uid), memory),
  recordSet: async (uid: string, memory: PreferenceMemory, set: SetLog) => {
    const next: PreferenceMemory = {
      ...memory,
      updatedAtIso: new Date().toISOString(),
      avoidedExercises: set.substitutedFromExerciseId
        ? [...new Set([...memory.avoidedExercises, set.substitutedFromExerciseId])]
        : memory.avoidedExercises,
      preferredSubstitutions: set.substitutedFromExerciseId
        ? { ...memory.preferredSubstitutions, [set.substitutedFromExerciseId]: set.exerciseId }
        : memory.preferredSubstitutions,
      lighterLoadBias:
        set.actualLoad < set.prescribedLoad || set.userOverride
          ? Math.min(memory.lighterLoadBias + 0.04, 0.2)
          : Math.max(memory.lighterLoadBias - 0.02, 0),
      overrideCount: memory.overrideCount + (set.userOverride ? 1 : 0),
      crowdedAvoidanceCount:
        memory.crowdedAvoidanceCount + (set.overrideReason.toLowerCase().includes('crowd') ? 1 : 0),
      hardSessionCount: memory.hardSessionCount,
      easySessionCount: memory.easySessionCount,
    }

    await setTypedDoc(preferenceMemoryPath(uid), next)
    return next
  },
  recordSessionFeedback: async (
    uid: string,
    memory: PreferenceMemory,
    feedback: 'too-hard' | 'ok' | 'too-easy' | null,
  ) => {
    const next: PreferenceMemory = {
      ...memory,
      updatedAtIso: new Date().toISOString(),
      lighterLoadBias:
        feedback === 'too-hard'
          ? Math.min(memory.lighterLoadBias + 0.05, 0.25)
          : feedback === 'too-easy'
            ? Math.max(memory.lighterLoadBias - 0.04, 0)
            : memory.lighterLoadBias,
      hardSessionCount: memory.hardSessionCount + (feedback === 'too-hard' ? 1 : 0),
      easySessionCount: memory.easySessionCount + (feedback === 'too-easy' ? 1 : 0),
    }

    await setTypedDoc(preferenceMemoryPath(uid), next)
    return next
  },
}
