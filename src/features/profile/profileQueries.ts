import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ProfileCore, ProfilePreferences } from '../../domain/models'
import { queryKeys } from '../../lib/query/keys'
import { useAuthedUid } from '../../lib/query/useAuthedQuery'
import { profileRepository } from './profileRepository'

export function useProfileCoreQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.profileCore(uid),
    queryFn: () => profileRepository.getCore(uid),
  })
}

export function useSaveProfileCoreMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (core: ProfileCore) => profileRepository.saveCore(uid, core),
    onSuccess: (_, core) => queryClient.setQueryData(queryKeys.profileCore(uid), core),
  })
}

export function useProfilePreferencesQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.profilePreferences(uid),
    queryFn: () => profileRepository.getPreferences(uid),
  })
}

export function useSaveProfilePreferencesMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (preferences: ProfilePreferences) =>
      profileRepository.savePreferences(uid, preferences),
    onSuccess: (_, preferences) => queryClient.setQueryData(queryKeys.profilePreferences(uid), preferences),
  })
}
