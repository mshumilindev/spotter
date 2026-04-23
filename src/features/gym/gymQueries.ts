import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { GymPatterns, GymSetup } from '../../domain/models'
import { queryKeys } from '../../lib/query/keys'
import { useAuthedUid } from '../../lib/query/useAuthedQuery'
import { gymRepository } from './gymRepository'

export function useGymSetupQuery() {
  const uid = useAuthedUid()
  return useQuery({ queryKey: queryKeys.gymSetup(uid), queryFn: () => gymRepository.getSetup(uid) })
}

export function useSaveGymSetupMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (setup: GymSetup) => gymRepository.saveSetup(uid, setup),
    onSuccess: (_, setup) => queryClient.setQueryData(queryKeys.gymSetup(uid), setup),
  })
}

export function useGymPatternsQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.gymPatterns(uid),
    queryFn: () => gymRepository.getPatterns(uid),
  })
}

export function useSaveGymPatternsMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patterns: GymPatterns) => gymRepository.savePatterns(uid, patterns),
    onSuccess: (_, patterns) => queryClient.setQueryData(queryKeys.gymPatterns(uid), patterns),
  })
}
