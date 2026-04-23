import { defaultBodyStatus } from '../../domain/defaults'
import type { BodyStatus } from '../../domain/models'
import { getTypedDoc, setTypedDoc } from '../../lib/firestore/doc'
import { bodyStatusPath } from '../../lib/firestore/paths'

export const bodyRepository = {
  getStatus: (uid: string) => getTypedDoc<BodyStatus>(bodyStatusPath(uid), defaultBodyStatus),
  saveStatus: (uid: string, status: BodyStatus) => setTypedDoc(bodyStatusPath(uid), status),
}
