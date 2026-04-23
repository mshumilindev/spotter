import { defaultProfileCore, defaultProfilePreferences } from '../../domain/defaults'
import type { ProfileCore, ProfilePreferences } from '../../domain/models'
import { getTypedDoc, setTypedDoc } from '../../lib/firestore/doc'
import { profileCorePath, profilePreferencesPath } from '../../lib/firestore/paths'

export const profileRepository = {
  getCore: (uid: string) => getTypedDoc<ProfileCore>(profileCorePath(uid), defaultProfileCore),
  saveCore: (uid: string, core: ProfileCore) => setTypedDoc(profileCorePath(uid), core),
  getPreferences: (uid: string) =>
    getTypedDoc<ProfilePreferences>(profilePreferencesPath(uid), defaultProfilePreferences),
  savePreferences: (uid: string, preferences: ProfilePreferences) =>
    setTypedDoc(profilePreferencesPath(uid), preferences),
}
