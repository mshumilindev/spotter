import { defaultHabitLog, getDateKey } from '../../domain/defaults'
import type { HabitLog } from '../../domain/models'
import { getTypedDoc, setTypedDoc } from '../../lib/firestore/doc'
import { habitLogPath, habitsTodayPath } from '../../lib/firestore/paths'

export const habitsRepository = {
  getToday: (uid: string) => getTypedDoc<HabitLog>(habitsTodayPath(uid), defaultHabitLog()),
  saveToday: async (uid: string, habits: HabitLog) => {
    await setTypedDoc(habitsTodayPath(uid), habits)
    await setTypedDoc(habitLogPath(uid, habits.dateKey || getDateKey()), habits)
  },
}
