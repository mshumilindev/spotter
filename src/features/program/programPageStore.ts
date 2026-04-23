import { create } from 'zustand'
import type { ProgramMeta, SavedProgram } from '../../domain/models'

type ProgramPageState = {
  program: SavedProgram | null
  meta: ProgramMeta | null
  hasLoaded: boolean
  lastLoadedAt: number | null
  hydrate: (program: SavedProgram, meta: ProgramMeta) => void
}

export const useProgramPageStore = create<ProgramPageState>((set) => ({
  program: null,
  meta: null,
  hasLoaded: false,
  lastLoadedAt: null,
  hydrate: (program, meta) => set({ program, meta, hasLoaded: true, lastLoadedAt: Date.now() }),
}))
