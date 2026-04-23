import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { defaultGymSetup, defaultHabitLog, defaultPreferenceMemory } from '../domain/defaults'
import { exerciseLibrary } from '../domain/exercises'
import type { SetLog, WorkoutSession } from '../domain/models'
import { adaptationForSet, buildTrainingState, gymIntelligenceEngine, lifestyleEngine } from '../engines/spotterEngine'
import { useGymSetupQuery } from '../features/gym/gymQueries'
import { useHabitsTodayQuery } from '../features/habits/habitsQueries'
import {
  usePreferenceMemoryQuery,
  useRecordPreferenceMemoryMutation,
  useRecordSessionFeedbackMutation,
} from '../features/memory/preferenceMemoryQueries'
import { useCurrentProgramQuery } from '../features/program/programQueries'
import {
  useActiveSessionQuery,
  useAddSetMutation,
  useCompleteSessionMutation,
  useCreateSessionMutation,
  useSessionSetsQuery,
} from '../features/workout/sessionQueries'
import { useWorkoutDraftStore } from '../features/workout/workoutDraftStore'
import { useWorkoutPageStore } from '../features/workout/workoutPageStore'
import { NumberField, Panel, WorkoutSkeleton } from '../components/ui'

function emptySessionSummary(): WorkoutSession['summary'] {
  return {
    totalSets: 0,
    totalReps: 0,
    totalVolume: 0,
    averageRpe: null,
    adherence: 0,
    failureCount: 0,
    feedback: null,
    exerciseSummaries: [],
  }
}

function summarizeSets(
  sets: SetLog[],
  plannedSets: number,
  feedback: WorkoutSession['summary']['feedback'],
): WorkoutSession['summary'] {
  const totalSets = sets.length
  const totalReps = sets.reduce((sum, set) => sum + set.actualReps, 0)
  const totalVolume = sets.reduce((sum, set) => sum + set.actualReps * set.actualLoad, 0)
  const averageRpe = totalSets ? sets.reduce((sum, set) => sum + set.rpe, 0) / totalSets : null
  const failureCount = sets.filter((set) => set.actualReps < Number(set.targetReps.split('-')[0]) || set.rpe >= 9.5).length
  const byExercise = new Map<string, WorkoutSession['summary']['exerciseSummaries'][number]>()

  sets.forEach((set) => {
    const current = byExercise.get(set.exerciseId) ?? {
      exerciseId: set.exerciseId,
      exerciseName: set.exerciseName,
      sets: 0,
      reps: 0,
      volume: 0,
      averageRpe: 0,
    }
    const nextSets = current.sets + 1
    byExercise.set(set.exerciseId, {
      ...current,
      sets: nextSets,
      reps: current.reps + set.actualReps,
      volume: current.volume + set.actualReps * set.actualLoad,
      averageRpe: (current.averageRpe * current.sets + set.rpe) / nextSets,
    })
  })

  return {
    totalSets,
    totalReps,
    totalVolume,
    averageRpe,
    adherence: plannedSets ? Math.min(totalSets / plannedSets, 1) : 0,
    failureCount,
    feedback,
    exerciseSummaries: Array.from(byExercise.values()),
  }
}

export function WorkoutPage() {
  const program = useCurrentProgramQuery()
  const activeSession = useActiveSessionQuery()
  const sessionId = activeSession.data?.id ?? null
  const sets = useSessionSetsQuery(sessionId)
  const habits = useHabitsTodayQuery()
  const gym = useGymSetupQuery()
  const preferenceMemory = usePreferenceMemoryQuery()
  const recordPreferenceMemory = useRecordPreferenceMemoryMutation()
  const recordSessionFeedback = useRecordSessionFeedbackMutation()
  const createSession = useCreateSessionMutation()
  const completeSession = useCompleteSessionMutation()
  const addSet = useAddSetMutation(sessionId)
  const {
    actualReps,
    actualLoad,
    rpe,
    userOverride,
    overrideReason,
    setActualReps,
    setActualLoad,
    setRpe,
    setUserOverride,
    setOverrideReason,
    resetSetDraft,
  } = useWorkoutDraftStore()
  const storeActiveSession = useWorkoutPageStore((state) => state.activeSession)
  const storeSets = useWorkoutPageStore((state) => state.sets)
  const workoutHasLoaded = useWorkoutPageStore((state) => state.hasLoaded)
  const hydrateSession = useWorkoutPageStore((state) => state.hydrateSession)
  const appendSet = useWorkoutPageStore((state) => state.appendSet)
  const clearSession = useWorkoutPageStore((state) => state.clearSession)
  const [writeState, setWriteState] = useState<'idle' | 'saving' | 'error'>('idle')
  const [replacementId, setReplacementId] = useState<string | null>(null)
  const [sessionFeedback, setSessionFeedback] = useState<WorkoutSession['summary']['feedback']>('ok')
  const firstDay = program.data?.days[0]
  const loadedSets = useMemo(() => sets.data ?? [], [sets.data])
  const loggedSets = workoutHasLoaded ? storeSets : loadedSets
  const plannedSetSlots = useMemo(
    () => firstDay?.exercises.flatMap((exercise) => Array.from({ length: exercise.sets }, () => exercise)) ?? [],
    [firstDay],
  )
  const plannedSetCount = plannedSetSlots.length
  const nextExercise = useMemo(() => {
    if (!firstDay) return null
    return plannedSetSlots[loggedSets.length] ?? null
  }, [firstDay, loggedSets.length, plannedSetSlots])
  const currentExercise = useMemo(() => {
    if (!nextExercise || !replacementId) return nextExercise
    const replacement = exerciseLibrary.find((exercise) => exercise.id === replacementId)
    return replacement
      ? {
          ...nextExercise,
          exercise: replacement,
          note: `manual substitution for ${nextExercise.exercise.name}`,
        }
      : nextExercise
  }, [nextExercise, replacementId])
  const substitutionOptions = useMemo(() => {
    if (!nextExercise) return []
    return exerciseLibrary
      .filter((exercise) => exercise.substitutionGroup === nextExercise.exercise.substitutionGroup)
      .filter((exercise) => exercise.id !== nextExercise.exercise.id)
  }, [nextExercise])

  useEffect(() => {
    if (!activeSession.isLoading && (!sessionId || !sets.isLoading)) {
      hydrateSession(activeSession.data ?? null, loadedSets)
    }
  }, [activeSession.data, activeSession.isLoading, hydrateSession, loadedSets, sessionId, sets.isLoading])

  useEffect(() => {
    if (currentExercise && actualLoad === 0) setActualLoad(currentExercise.load)
  }, [actualLoad, currentExercise, setActualLoad])

  if (!workoutHasLoaded && (program.isLoading || activeSession.isLoading || habits.isLoading || gym.isLoading)) {
    return <WorkoutSkeleton />
  }
  if (!program.data?.days.length || !firstDay) {
    return (
      <section className="screen-hero">
        <div>
          <span>Program required</span>
          <h2>Generate a program first</h2>
          <p>Workout sessions need a saved plan so Spotter can log sets and adapt the next prescription.</p>
        </div>
        <Link className="primary-action hero-link" to="/program">
          Generate program
        </Link>
      </section>
    )
  }

  const gymSetup = gym.data ?? defaultGymSetup
  const habitsToday = habits.data ?? defaultHabitLog()
  const trainingState =
    buildTrainingState(
      lifestyleEngine(habitsToday),
      gymIntelligenceEngine({
        hour: gymSetup.trainingHour,
        crowd: gymSetup.crowd,
        unavailable: gymSetup.unavailable,
        feedback: gymSetup.feedback,
      }),
    )
  const adaptation =
    currentExercise && trainingState
      ? adaptationForSet({ ...currentExercise, load: actualLoad || currentExercise.load }, actualReps, rpe, trainingState)
      : null

  const startSession = () => {
    const now = new Date().toISOString()
    const session: WorkoutSession = {
      id: crypto.randomUUID(),
      programVersion: program.data.version,
      dayName: firstDay.name,
      status: 'active',
      startedAtIso: now,
      completedAtIso: null,
      summary: emptySessionSummary(),
    }
    setWriteState('saving')
    createSession.mutateAsync(session)
      .then(() => {
        hydrateSession(session, [])
        setWriteState('idle')
      })
      .catch(() => setWriteState('error'))
  }

  const saveSet = () => {
    const active = storeActiveSession ?? activeSession.data
    if (!active || !currentExercise || !adaptation) return
    const set: SetLog = {
      id: crypto.randomUUID(),
      exerciseId: currentExercise.exercise.id,
      exerciseName: currentExercise.exercise.name,
      setNumber: loggedSets.length + 1,
      targetReps: currentExercise.reps,
      prescribedLoad: currentExercise.load,
      actualLoad: actualLoad || currentExercise.load,
      actualReps,
      rpe,
      userOverride,
      overrideReason,
      substitutedFromExerciseId: replacementId ? nextExercise?.exercise.id ?? null : null,
      nextLoad: adaptation.nextLoad,
      nextReps: adaptation.nextReps,
      createdAtIso: new Date().toISOString(),
    }
    setWriteState('saving')
    addSet.mutateAsync(set)
      .then(() => {
        appendSet(set)
        void recordPreferenceMemory.mutateAsync({
          memory: preferenceMemory.data ?? defaultPreferenceMemory,
          set,
        })
        setReplacementId(null)
        resetSetDraft()
        setWriteState('idle')
      })
      .catch(() => setWriteState('error'))
  }

  const finishSession = () => {
    const active = storeActiveSession ?? activeSession.data
    if (!active || !firstDay) return
    const plannedSets = firstDay.exercises.reduce((sum, exercise) => sum + exercise.sets, 0)

    setWriteState('saving')
    completeSession.mutateAsync({
      ...active,
      summary: summarizeSets(loggedSets, plannedSets, sessionFeedback),
    }).then(() => {
      void recordSessionFeedback.mutateAsync({
        memory: preferenceMemory.data ?? defaultPreferenceMemory,
        feedback: sessionFeedback,
      })
      clearSession()
      setWriteState('idle')
    }).catch(() => setWriteState('error'))
  }

  return (
    <div className="workspace single">
      <Panel title="Session">
        {(storeActiveSession ?? activeSession.data) ? (
          <div className="program-toolbar">
            <div>
              <strong>{(storeActiveSession ?? activeSession.data)?.dayName}</strong>
              <p className="muted">
                Started {new Date((storeActiveSession ?? activeSession.data)?.startedAtIso ?? '').toLocaleString()} · {loggedSets.length} sets logged
              </p>
            </div>
            <button className="primary-action secondary" type="button" disabled={writeState === 'saving'} onClick={finishSession}>
              Finish session
            </button>
          </div>
        ) : (
          <button className="primary-action" type="button" disabled={writeState === 'saving'} onClick={startSession}>
            Start {firstDay.name}
          </button>
        )}
      </Panel>

      {(storeActiveSession ?? activeSession.data) ? (
        <Panel title="Session feedback">
          <div className="button-row">
            {(['too-hard', 'ok', 'too-easy'] as const).map((feedback) => (
              <button
                className={sessionFeedback === feedback ? 'primary-action compact' : 'primary-action secondary compact'}
                key={feedback}
                type="button"
                onClick={() => setSessionFeedback(feedback)}
              >
                {feedback}
              </button>
            ))}
          </div>
        </Panel>
      ) : null}

      <Panel title="Workout flow">
        {(storeActiveSession ?? activeSession.data) && currentExercise && adaptation ? (
          <>
            <section className="workout-flow-console">
              <div className="set-progress-rail">
                {plannedSetSlots.map((slot, index) => (
                  <span
                    className={index < loggedSets.length ? 'done' : index === loggedSets.length ? 'current' : ''}
                    key={`${slot.exercise.id}-${index}`}
                    title={`${slot.exercise.name} set ${index + 1}`}
                  />
                ))}
              </div>
              <div className="workout-current">
                <p className="eyebrow">Set {loggedSets.length + 1} of {plannedSetCount}</p>
                <h3>{currentExercise.exercise.name}</h3>
                <p>Target {currentExercise.reps} reps · {currentExercise.load} kg · {currentExercise.exercise.movement}</p>
              </div>
              <div className="system-recommendation">
                <span>System recommendation</span>
                <strong>{adaptation.title}</strong>
                <p>{adaptation.reason}</p>
                <small>Next prescription: {adaptation.nextLoad} kg · {adaptation.nextReps}</small>
              </div>
            </section>
            <div className="grid two">
              <NumberField label="Actual reps" suffix="reps" value={actualReps} min={0} max={30} step={1} onChange={setActualReps} />
              <NumberField label="Actual load" suffix="kg" value={actualLoad || currentExercise.load} min={0} max={320} step={2.5} onChange={setActualLoad} />
              <NumberField label="RPE" suffix="/10" value={rpe} min={5} max={10} step={0.5} onChange={setRpe} />
            </div>
            {substitutionOptions.length ? (
              <label className="field">
                <span>Quick substitute</span>
                <select value={replacementId ?? ''} onChange={(event) => setReplacementId(event.target.value || null)}>
                  <option value="">Keep prescribed exercise</option>
                  {substitutionOptions.map((exercise) => (
                    <option key={exercise.id} value={exercise.id}>{exercise.name}</option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="toggle-row">
              <input type="checkbox" checked={userOverride} onChange={(event) => setUserOverride(event.target.checked)} />
              <span>Manual override</span>
            </label>
            {userOverride ? (
              <label className="field">
                <span>Reason</span>
                <textarea value={overrideReason} onChange={(event) => setOverrideReason(event.target.value)} />
              </label>
            ) : null}
            <button className="primary-action compact" type="button" disabled={writeState === 'saving'} onClick={saveSet}>
              Save set
            </button>
          </>
        ) : (storeActiveSession ?? activeSession.data) ? (
          <p className="muted">All planned sets are logged. Finish the session.</p>
        ) : (
          <p className="muted">Start a session to log sets.</p>
        )}
      </Panel>
      {writeState === 'error' ? <p className="error-text">Workout save failed.</p> : null}

      <Panel title="Logged sets">
        {loggedSets.length ? (
          <div className="exercise-table">
            {loggedSets.map((set) => (
              <div className="exercise-row" key={set.id}>
                <strong>{set.exerciseName}</strong>
                <span>{set.actualReps} reps</span>
                <span>RPE {set.rpe}</span>
                <small>{set.actualLoad} kg · Next {set.nextLoad} kg</small>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">No sets logged yet.</p>
        )}
      </Panel>
    </div>
  )
}
