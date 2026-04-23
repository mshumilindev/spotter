import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { SetLog, WorkoutSession } from '../../domain/models'
import { queryKeys } from '../../lib/query/keys'
import { useAuthedUid } from '../../lib/query/useAuthedQuery'
import { sessionRepository } from './sessionRepository'

export function useRecentSessionsQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.recentSessions(uid),
    queryFn: () => sessionRepository.getRecent(uid),
  })
}

export function useActiveSessionQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.activeSession(uid),
    queryFn: () => sessionRepository.getActive(uid),
  })
}

export function useSessionSetsQuery(sessionId: string | null) {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: sessionId ? queryKeys.sessionSets(uid, sessionId) : ['sessionSets', uid, 'none'],
    queryFn: () => sessionRepository.getSets(uid, sessionId!),
    enabled: Boolean(sessionId),
  })
}

export function useCreateSessionMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (session: WorkoutSession) => sessionRepository.create(uid, session),
    onSuccess: (session) => {
      queryClient.setQueryData(queryKeys.activeSession(uid), session)
      queryClient.setQueryData<WorkoutSession[]>(queryKeys.recentSessions(uid), (current = []) => [
        session,
        ...current.filter((item) => item.id !== session.id),
      ].slice(0, 5))
    },
  })
}

export function useCompleteSessionMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (session: WorkoutSession) => sessionRepository.complete(uid, session),
    onSuccess: (_, session) => {
      const completed = { ...session, status: 'completed' as const, completedAtIso: new Date().toISOString() }
      queryClient.setQueryData(queryKeys.activeSession(uid), null)
      queryClient.setQueryData<WorkoutSession[]>(queryKeys.recentSessions(uid), (current = []) => [
        completed,
        ...current.filter((item) => item.id !== session.id),
      ].slice(0, 5))
    },
  })
}

export function useAddSetMutation(sessionId: string | null) {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (set: SetLog) => sessionRepository.addSet(uid, sessionId!, set),
    onSuccess: (set) => {
      if (sessionId) {
        queryClient.setQueryData<SetLog[]>(queryKeys.sessionSets(uid, sessionId), (current = []) => [
          ...current.filter((item) => item.id !== set.id),
          set,
        ])
      }
    },
  })
}
