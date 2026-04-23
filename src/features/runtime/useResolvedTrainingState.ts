import {
  defaultBodyStatus,
  defaultGymSetup,
  defaultHabitLog,
  defaultPreferenceMemory,
  defaultProfileCore,
  defaultProfilePreferences,
} from '../../domain/defaults'
import type { ProgramInputs } from '../../domain/models'
import { resolveTrainingRuntime } from '../../engines/spotterEngine'
import { useBodyStatusQuery } from '../body/bodyQueries'
import { useGymSetupQuery } from '../gym/gymQueries'
import { useHabitsTodayQuery } from '../habits/habitsQueries'
import { usePreferenceMemoryQuery } from '../memory/preferenceMemoryQueries'
import { useProfileCoreQuery, useProfilePreferencesQuery } from '../profile/profileQueries'
import { useCurrentProgramQuery } from '../program/programQueries'
import { useRecentSessionsQuery } from '../workout/sessionQueries'

export function useResolvedTrainingState() {
  const core = useProfileCoreQuery()
  const preferences = useProfilePreferencesQuery()
  const gym = useGymSetupQuery()
  const habits = useHabitsTodayQuery()
  const body = useBodyStatusQuery()
  const memory = usePreferenceMemoryQuery()
  const program = useCurrentProgramQuery()
  const recentSessions = useRecentSessionsQuery()

  const isLoading =
    core.isLoading ||
    preferences.isLoading ||
    gym.isLoading ||
    habits.isLoading ||
    body.isLoading ||
    memory.isLoading ||
    program.isLoading ||
    recentSessions.isLoading
  const input: ProgramInputs = {
    profileCore: core.data ?? defaultProfileCore,
    profilePreferences: preferences.data ?? defaultProfilePreferences,
    gymSetup: gym.data ?? defaultGymSetup,
    habitsToday: habits.data ?? defaultHabitLog(),
    bodyStatus: body.data ?? defaultBodyStatus,
    preferenceMemory: memory.data ?? defaultPreferenceMemory,
    recentSessions: recentSessions.data ?? [],
  }

  return {
    isLoading,
    hasError: Boolean(core.error || preferences.error || gym.error || habits.error || body.error || memory.error || program.error || recentSessions.error),
    input,
    program: program.data ?? null,
    recentSessions: recentSessions.data ?? [],
    runtime: resolveTrainingRuntime(input, program.data ?? null),
  }
}
