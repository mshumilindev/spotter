import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { BodyStatus } from '../../domain/models'
import { queryKeys } from '../../lib/query/keys'
import { useAuthedUid } from '../../lib/query/useAuthedQuery'
import { bodyRepository } from './bodyRepository'

export function useBodyStatusQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.bodyStatus(uid),
    queryFn: () => bodyRepository.getStatus(uid),
  })
}

export function useSaveBodyStatusMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (status: BodyStatus) => bodyRepository.saveStatus(uid, status),
    onSuccess: (_, status) => queryClient.setQueryData(queryKeys.bodyStatus(uid), status),
  })
}
