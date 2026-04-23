import { defaultProgramMeta } from '../../domain/defaults'
import type { ProgramMeta, SavedProgram } from '../../domain/models'
import { getTypedDoc, setTypedDoc } from '../../lib/firestore/doc'
import { currentProgramPath, programMetaPath } from '../../lib/firestore/paths'

const emptyProgram: SavedProgram = {
  id: 'current',
  version: 0,
  generatedAtIso: '',
  updatedAtIso: '',
  inputHash: '',
  days: [],
  explanations: [],
}

export const programRepository = {
  getCurrent: (uid: string) => getTypedDoc<SavedProgram>(currentProgramPath(uid), emptyProgram),
  saveCurrent: async (uid: string, program: SavedProgram) => {
    await setTypedDoc(currentProgramPath(uid), program)
    await setTypedDoc<ProgramMeta>(programMetaPath(uid), {
      lastGeneratedAtIso: program.generatedAtIso,
      version: program.version,
      inputHash: program.inputHash,
    })
  },
  getMeta: (uid: string) => getTypedDoc<ProgramMeta>(programMetaPath(uid), defaultProgramMeta),
}
