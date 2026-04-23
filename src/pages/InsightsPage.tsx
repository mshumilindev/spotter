import { useEffect, useState } from 'react'
import {
  defaultGymSetup,
  defaultHabitLog,
  defaultPreferenceMemory,
  defaultProfileCore,
  defaultProfilePreferences,
  defaultBodyStatus,
} from '../domain/defaults'
import type { HabitLog } from '../domain/models'
import { buildDailyInsights } from '../engines/spotterEngine'
import { useBodyStatusQuery } from '../features/body/bodyQueries'
import { useHabitsDraftStore } from '../features/habits/habitsDraftStore'
import { useGymSetupQuery } from '../features/gym/gymQueries'
import { useHabitsTodayQuery, useSaveHabitsTodayMutation } from '../features/habits/habitsQueries'
import { usePreferenceMemoryQuery } from '../features/memory/preferenceMemoryQueries'
import { useTodayInsightsQuery, useSaveTodayInsightsMutation } from '../features/insights/insightsQueries'
import { useProfileCoreQuery, useProfilePreferencesQuery } from '../features/profile/profileQueries'
import { useRecentSessionsQuery } from '../features/workout/sessionQueries'
import { Field, InsightsSkeleton, NumberField } from '../components/ui'
import { SystemMap } from '../components/SystemVisuals'

export function InsightsPage() {
  const core = useProfileCoreQuery()
  const preferences = useProfilePreferencesQuery()
  const gym = useGymSetupQuery()
  const habits = useHabitsTodayQuery()
  const body = useBodyStatusQuery()
  const preferenceMemory = usePreferenceMemoryQuery()
  const insights = useTodayInsightsQuery()
  const sessions = useRecentSessionsQuery()

  if (
    core.isLoading ||
    preferences.isLoading ||
    gym.isLoading ||
    habits.isLoading ||
    body.isLoading ||
    insights.isLoading ||
    preferenceMemory.isLoading
  ) {
    return <InsightsSkeleton />
  }

  return (
    <InsightsContent
      habits={habits.data ?? defaultHabitLog()}
      insights={insights.data}
      input={{
        profileCore: core.data ?? defaultProfileCore,
        profilePreferences: preferences.data ?? defaultProfilePreferences,
        gymSetup: gym.data ?? defaultGymSetup,
        habitsToday: habits.data ?? defaultHabitLog(),
        bodyStatus: body.data ?? defaultBodyStatus,
        preferenceMemory: preferenceMemory.data ?? defaultPreferenceMemory,
      }}
      recentSessions={sessions.data ?? []}
    />
  )
}

function InsightsContent({
  habits,
  insights,
  input,
  recentSessions,
}: {
  habits: HabitLog
  insights: ReturnType<typeof buildDailyInsights> | undefined
  input: Parameters<typeof buildDailyInsights>[0]
  recentSessions: Parameters<typeof buildDailyInsights>[1]
}) {
  const { draft, sourceKey, setDraft, patchDraft } = useHabitsDraftStore()
  const saveHabitsToday = useSaveHabitsTodayMutation()
  const saveTodayInsights = useSaveTodayInsightsMutation()
  const [habitsSaveState, setHabitsSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [insightsSaveState, setInsightsSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const habitsKey = JSON.stringify(habits)

  useEffect(() => {
    if (!draft || sourceKey !== habitsKey) {
      setDraft(habits, habitsKey)
    }
  }, [draft, habits, habitsKey, setDraft, sourceKey])

  if (!draft) {
    return <InsightsSkeleton />
  }

  const dirty = JSON.stringify(draft) !== habitsKey
  const computed = buildDailyInsights({ ...input, habitsToday: draft }, recentSessions)
  const shown = insights?.dateKey === draft.dateKey ? insights : computed
  const recoveryTone = shown.recoveryScore < 55 ? 'amber' : 'mint'
  const habitScore = Math.round(
    ((Math.min(draft.sleepHours / 8, 1) + Math.min(draft.proteinGrams / 160, 1) + Math.min(draft.waterLiters / 3, 1)) / 3) * 100,
  )

  return (
    <div className="insights-control">
      <SystemMap
        title="Daily decision map"
        decision={shown.action}
        subtitle={`Recovery ${shown.recoveryScore}% · cardio ${shown.cardioSuggestion} · ${shown.compliance}`}
        nodes={[
          { id: 'sleep', label: 'Sleep', value: `${draft.sleepHours}h`, score: (draft.sleepHours / 8) * 100, tone: 'blue' },
          { id: 'protein', label: 'Protein', value: `${draft.proteinGrams}g`, score: (draft.proteinGrams / 180) * 100, tone: 'mint' },
          { id: 'water', label: 'Water', value: `${draft.waterLiters}L`, score: (draft.waterLiters / 3.5) * 100, tone: 'blue' },
          { id: 'alcohol', label: 'Alcohol', value: `${draft.alcoholUnits}u`, score: Math.max(0, 100 - draft.alcoholUnits * 18), tone: draft.alcoholUnits ? 'amber' : 'mint' },
          { id: 'steps', label: 'Steps', value: `${Math.round(draft.steps / 1000)}k`, score: (draft.steps / 12000) * 100, tone: 'amber' },
          { id: 'recovery', label: 'Recover', value: `${shown.recoveryScore}%`, score: shown.recoveryScore, tone: recoveryTone },
        ]}
      />

      <section className="habit-console">
        <div className="habit-console-header">
          <div>
            <span>Habits today</span>
            <h2>{dirty ? 'Unsaved inputs' : habitsSaveState === 'saved' ? 'Saved signals' : 'Signals ready'}</h2>
          </div>
          <div className="habit-score">
            <strong>{habitScore}</strong>
            <small>input quality</small>
          </div>
        </div>
        <div className="habit-input-grid">
          <NumberField label="Sleep" suffix="h" value={draft.sleepHours} min={3} max={10} step={0.5} onChange={(sleepHours) => patchDraft({ sleepHours })} />
          <NumberField label="Protein" suffix="g" value={draft.proteinGrams} min={40} max={260} step={5} onChange={(proteinGrams) => patchDraft({ proteinGrams })} />
          <NumberField label="Water" suffix="L" value={draft.waterLiters} min={0.5} max={6} step={0.1} onChange={(waterLiters) => patchDraft({ waterLiters })} />
          <NumberField label="Alcohol" suffix="u" value={draft.alcoholUnits} min={0} max={8} step={1} onChange={(alcoholUnits) => patchDraft({ alcoholUnits })} />
        </div>
        <Field label="Activity">
          <input
            type="range"
            min="1000"
            max="16000"
            step="500"
            value={draft.steps}
            onChange={(event) =>
              patchDraft({ steps: Number(event.target.value) })
            }
          />
          <span className="range-value">{draft.steps.toLocaleString()} steps</span>
        </Field>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={draft.mealsReady}
            onChange={(event) =>
              patchDraft({ mealsReady: event.target.checked })
            }
          />
          <span>Meals are ready before training</span>
        </label>
        <div className="button-row">
          <button
            className="primary-action"
            type="button"
            disabled={habitsSaveState === 'saving' || !dirty}
            onClick={() => {
              setHabitsSaveState('saving')
              saveHabitsToday.mutateAsync(draft)
                .then(() => {
                  setDraft(draft)
                  setHabitsSaveState('saved')
                })
                .catch(() => setHabitsSaveState('error'))
            }}
          >
            Save habits
          </button>
          <button
            className="primary-action secondary"
            type="button"
            disabled={insightsSaveState === 'saving'}
            onClick={() => {
              setInsightsSaveState('saving')
              saveTodayInsights.mutateAsync(computed)
                .then(() => setInsightsSaveState('saved'))
                .catch(() => setInsightsSaveState('error'))
            }}
          >
            Cache today summary
          </button>
        </div>
        {habitsSaveState === 'error' || insightsSaveState === 'error' ? (
          <p className="error-text">Save failed.</p>
        ) : null}
      </section>

      <section className="insight-console">
        <div className="insight-decision">
          <span>Today action</span>
          <h2>{shown.action}</h2>
          <p>{shown.trend}</p>
        </div>
        <div className="insight-rack">
          <InsightTile label="Recovery" value={`${shown.recoveryScore}%`} tone="mint" />
          <InsightTile label="Cardio" value={shown.cardioSuggestion} tone="blue" />
          <InsightTile label="Compliance" value={shown.compliance} tone="amber" />
          <InsightTile label="Trend" value={shown.trend} tone="red" />
        </div>
      </section>
    </div>
  )
}

function InsightTile({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: 'mint' | 'blue' | 'amber' | 'red'
}) {
  return (
    <div className={`insight-tile ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
