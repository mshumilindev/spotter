import { defaultGymPatterns, defaultGymSetup } from '../../domain/defaults'
import type { GymPatterns, GymSetup } from '../../domain/models'
import { getTypedDoc, setTypedDoc } from '../../lib/firestore/doc'
import { gymPatternsPath, gymSetupPath } from '../../lib/firestore/paths'

export const gymRepository = {
  getSetup: (uid: string) => getTypedDoc<GymSetup>(gymSetupPath(uid), defaultGymSetup),
  saveSetup: (uid: string, setup: GymSetup) => setTypedDoc(gymSetupPath(uid), setup),
  getPatterns: (uid: string) => getTypedDoc<GymPatterns>(gymPatternsPath(uid), defaultGymPatterns),
  savePatterns: (uid: string, patterns: GymPatterns) => setTypedDoc(gymPatternsPath(uid), patterns),
}
