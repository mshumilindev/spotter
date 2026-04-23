import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DailyInsights } from '../../domain/models'
import { queryKeys } from '../../lib/query/keys'
import { useAuthedUid } from '../../lib/query/useAuthedQuery'
import { insightsRepository } from './insightsRepository'

export function useTodayInsightsQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.todayInsights(uid),
    queryFn: () => insightsRepository.getToday(uid),
  })
}

export function useSaveTodayInsightsMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (insights: DailyInsights) => insightsRepository.saveToday(uid, insights),
    onSuccess: (_, insights) => queryClient.setQueryData(queryKeys.todayInsights(uid), insights),
  })
}
