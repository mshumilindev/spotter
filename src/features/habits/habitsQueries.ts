import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { HabitLog } from '../../domain/models'
import { queryKeys } from '../../lib/query/keys'
import { useAuthedUid } from '../../lib/query/useAuthedQuery'
import { habitsRepository } from './habitsRepository'

export function useHabitsTodayQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.habitsToday(uid),
    queryFn: () => habitsRepository.getToday(uid),
  })
}

export function useSaveHabitsTodayMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (habits: HabitLog) => habitsRepository.saveToday(uid, habits),
    onSuccess: (_, habits) => queryClient.setQueryData(queryKeys.habitsToday(uid), habits),
  })
}
