import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PreferenceMemory, SetLog } from '../../domain/models'
import { queryKeys } from '../../lib/query/keys'
import { useAuthedUid } from '../../lib/query/useAuthedQuery'
import { preferenceMemoryRepository } from './preferenceMemoryRepository'

export function usePreferenceMemoryQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.preferenceMemory(uid),
    queryFn: () => preferenceMemoryRepository.get(uid),
  })
}

export function useRecordPreferenceMemoryMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ memory, set }: { memory: PreferenceMemory; set: SetLog }) =>
      preferenceMemoryRepository.recordSet(uid, memory, set),
    onSuccess: (memory) => queryClient.setQueryData(queryKeys.preferenceMemory(uid), memory),
  })
}

export function useRecordSessionFeedbackMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ memory, feedback }: {
      memory: PreferenceMemory
      feedback: 'too-hard' | 'ok' | 'too-easy' | null
    }) => preferenceMemoryRepository.recordSessionFeedback(uid, memory, feedback),
    onSuccess: (memory) => queryClient.setQueryData(queryKeys.preferenceMemory(uid), memory),
  })
}
