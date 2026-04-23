export const userPath = (uid: string) => `users/${uid}`

export const profileCorePath = (uid: string) => `${userPath(uid)}/profile/core`
export const profilePreferencesPath = (uid: string) => `${userPath(uid)}/profile/preferences`
export const gymSetupPath = (uid: string) => `${userPath(uid)}/gym/setup`
export const gymPatternsPath = (uid: string) => `${userPath(uid)}/gym/patterns`
export const habitsTodayPath = (uid: string) => `${userPath(uid)}/habits/today`
export const habitLogPath = (uid: string, dateKey: string) => `${userPath(uid)}/habits/logs/${dateKey}`
export const currentProgramPath = (uid: string) => `${userPath(uid)}/program/current`
export const programMetaPath = (uid: string) => `${userPath(uid)}/program/meta`
export const bodyStatusPath = (uid: string) => `${userPath(uid)}/body/status`
export const todayInsightsPath = (uid: string) => `${userPath(uid)}/insights/today`
export const preferenceMemoryPath = (uid: string) => `${userPath(uid)}/memory/preferences`
export const sessionsPath = (uid: string) => `${userPath(uid)}/sessions`
export const sessionPath = (uid: string, sessionId: string) => `${sessionsPath(uid)}/${sessionId}`
export const sessionSetsPath = (uid: string, sessionId: string) =>
  `${sessionPath(uid, sessionId)}/sets`
export const sessionSetPath = (uid: string, sessionId: string, setId: string) =>
  `${sessionSetsPath(uid, sessionId)}/${setId}`
