import { defaultDailyInsights, getDateKey } from '../../domain/defaults'
import type { DailyInsights } from '../../domain/models'
import { getTypedDoc, setTypedDoc } from '../../lib/firestore/doc'
import { todayInsightsPath } from '../../lib/firestore/paths'

export const insightsRepository = {
  getToday: (uid: string) => getTypedDoc<DailyInsights>(todayInsightsPath(uid), defaultDailyInsights()),
  saveToday: (uid: string, insights: DailyInsights) =>
    setTypedDoc(todayInsightsPath(uid), { ...insights, dateKey: insights.dateKey || getDateKey() }),
}
