import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { SavedProgram } from '../../domain/models'
import { queryKeys } from '../../lib/query/keys'
import { useAuthedUid } from '../../lib/query/useAuthedQuery'
import { programRepository } from './programRepository'

export function useCurrentProgramQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.currentProgram(uid),
    queryFn: () => programRepository.getCurrent(uid),
  })
}

export function useProgramMetaQuery() {
  const uid = useAuthedUid()
  return useQuery({
    queryKey: queryKeys.programMeta(uid),
    queryFn: () => programRepository.getMeta(uid),
  })
}

export function useSaveCurrentProgramMutation() {
  const uid = useAuthedUid()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (program: SavedProgram) => programRepository.saveCurrent(uid, program),
    onSuccess: (_, program) => {
      queryClient.setQueryData(queryKeys.currentProgram(uid), program)
      queryClient.setQueryData(queryKeys.programMeta(uid), {
        lastGeneratedAtIso: program.generatedAtIso,
        version: program.version,
        inputHash: program.inputHash,
      })
    },
  })
}
