import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import {
  defaultBodyStatus,
  defaultGymSetup,
  defaultHabitLog,
  defaultPreferenceMemory,
  defaultProgramMeta,
  defaultProfileCore,
  defaultProfilePreferences,
} from '../domain/defaults'
import type { ProgramInputs, SavedProgram } from '../domain/models'
import { buildSavedProgram, hashProgramInputs, runDecisionEngine } from '../engines/spotterEngine'
import { SparkIcon, SaveIcon } from '../components/icons'
import { Panel, ProgramSkeleton, WizardShell } from '../components/ui'
import { SignalOption, SystemMap } from '../components/SystemVisuals'
import { useBodyStatusQuery } from '../features/body/bodyQueries'
import { useGymSetupQuery } from '../features/gym/gymQueries'
import { useHabitsTodayQuery } from '../features/habits/habitsQueries'
import { usePreferenceMemoryQuery } from '../features/memory/preferenceMemoryQueries'
import { useProfileCoreQuery, useProfilePreferencesQuery } from '../features/profile/profileQueries'
import { useProgramPageStore } from '../features/program/programPageStore'
import {
  useCurrentProgramQuery,
  useProgramMetaQuery,
  useSaveCurrentProgramMutation,
} from '../features/program/programQueries'
import { useRecentSessionsQuery } from '../features/workout/sessionQueries'

const steps = ['Inputs', 'Preview', 'Save']

export function ProgramPage() {
  const core = useProfileCoreQuery()
  const preferences = useProfilePreferencesQuery()
  const gym = useGymSetupQuery()
  const habits = useHabitsTodayQuery()
  const preferenceMemory = usePreferenceMemoryQuery()
  const body = useBodyStatusQuery()
  const currentProgram = useCurrentProgramQuery()
  const meta = useProgramMetaQuery()
  const recentSessions = useRecentSessionsQuery()
  const saveCurrentProgram = useSaveCurrentProgramMutation()
  const programStore = useProgramPageStore()
  const [step, setStep] = useState(0)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  useEffect(() => {
    if (!programStore.hasLoaded && currentProgram.data && meta.data) {
      programStore.hydrate(currentProgram.data, meta.data)
    }
  }, [currentProgram.data, meta.data, programStore])

  const isFirstLoad =
    !programStore.hasLoaded &&
    (core.isLoading ||
      preferences.isLoading ||
      gym.isLoading ||
      habits.isLoading ||
      body.isLoading ||
      preferenceMemory.isLoading ||
      currentProgram.isLoading ||
      meta.isLoading ||
      recentSessions.isLoading)

  if (isFirstLoad) return <ProgramSkeleton />

  const profileCore = core.data ?? defaultProfileCore
  const profilePreferences = preferences.data ?? defaultProfilePreferences
  const gymSetup = gym.data ?? defaultGymSetup
  const habitsToday = habits.data ?? defaultHabitLog()

  const input: ProgramInputs = {
    profileCore,
    profilePreferences,
    gymSetup,
    habitsToday,
    bodyStatus: body.data ?? defaultBodyStatus,
    recentSessions: recentSessions.data ?? [],
    preferenceMemory: preferenceMemory.data ?? defaultPreferenceMemory,
  }
  const inputHash = hashProgramInputs(input)
  const savedProgram =
    programStore.program ??
    currentProgram.data ?? {
      id: 'current',
      version: 0,
      generatedAtIso: '',
      updatedAtIso: '',
      inputHash: '',
      days: [],
      explanations: [],
    }
  const programMeta = programStore.meta ?? meta.data ?? defaultProgramMeta
  const previewProgram = buildSavedProgram(input, programMeta.version)
  const previewDecision = runDecisionEngine(input)
  const visibleProgram: SavedProgram = savedProgram.days.length ? savedProgram : previewProgram
  const isStale = Boolean(savedProgram.version && savedProgram.inputHash !== inputHash)
  const needsProgram = !savedProgram.days.length
  const primaryLabel = needsProgram ? 'Generate program' : isStale ? 'Update program' : 'Regenerate program'

  const saveProgram = () => {
    setSaveState('saving')
    saveCurrentProgram
      .mutateAsync(previewProgram)
      .then(() => {
        programStore.hydrate(previewProgram, {
          version: previewProgram.version,
          inputHash: previewProgram.inputHash,
          lastGeneratedAtIso: previewProgram.generatedAtIso,
        })
        setSaveState('saved')
        setStep(2)
      })
      .catch(() => setSaveState('error'))
  }

  return (
    <WizardShell
      title="Program setup"
      subtitle="Build the saved plan from your profile, gym, and habit inputs."
      activeStep={step}
      steps={steps}
      onBack={step > 0 ? () => setStep((value) => Math.max(value - 1, 0)) : undefined}
      onNext={step === steps.length - 1 ? saveProgram : () => setStep((value) => Math.min(value + 1, steps.length - 1))}
      nextLabel={step === steps.length - 1 ? primaryLabel : 'Next'}
      nextDisabled={saveState === 'saving'}
    >
      <SystemMap
        title="Program resolution map"
        decision={`${previewDecision.architecture.resolved} / ${previewDecision.architecture.phase}`}
        subtitle={previewDecision.architecture.reason}
        nodes={[
          { id: 'ready', label: 'Ready', value: `${Math.round(previewDecision.state.readiness)}%`, score: previewDecision.state.readiness, tone: 'mint' },
          { id: 'recovery', label: 'Recover', value: `${Math.round(previewDecision.state.recovery)}%`, score: previewDecision.state.recovery, tone: 'blue' },
          { id: 'gym', label: 'Gym', value: `${Math.round(100 - previewDecision.gym.density)}%`, score: Math.max(0, 100 - previewDecision.gym.density), tone: 'amber' },
          { id: 'body', label: 'Body', value: `${Math.round((body.data ?? defaultBodyStatus).confidence * 100)}%`, score: (body.data ?? defaultBodyStatus).confidence * 100, tone: 'mint' },
          { id: 'fit', label: 'Fit', value: `${Math.round(previewDecision.architecture.fitScore)}%`, score: previewDecision.architecture.fitScore, tone: 'mint' },
          { id: 'freq', label: 'Freq', value: `${profileCore.frequency}d`, score: (profileCore.frequency / 6) * 100, tone: 'blue' },
        ]}
      />

      {step === 0 ? (
        <div className="signal-option-grid compact">
          <SignalOption
            title={`${profileCore.goal.replace('-', ' ')} / ${profileCore.level}`}
            description={`${profileCore.frequency} days per week · ${profileCore.sessionMinutes} min sessions`}
            impact="Profile load"
            icon={<SparkIcon />}
            active
            score={88}
            onClick={() => setStep(1)}
          />
          <SignalOption
            title="Focus"
            description={profilePreferences.focusMuscles.length ? profilePreferences.focusMuscles.join(', ') : 'Balanced base'}
            impact="Volume distribution"
            icon={<SaveIcon />}
            active={Boolean(profilePreferences.focusMuscles.length)}
            score={profilePreferences.focusMuscles.length ? Math.min(profilePreferences.focusMuscles.length * 24, 96) : 50}
            onClick={() => setStep(1)}
          />
          <SignalOption
            title={`Train at ${gymSetup.trainingHour}:00`}
            description={`${gymSetup.crowd}% crowd · ${gymSetup.unavailable.length} unavailable items`}
            impact="Gym fit"
            icon={<SparkIcon />}
            active
            score={Math.max(20, 100 - gymSetup.crowd)}
            onClick={() => setStep(1)}
          />
          <SignalOption
            title={previewDecision.architecture.resolved}
            description={`${previewDecision.architecture.phase} phase · ${Math.round(previewDecision.architecture.fitScore)}% fit`}
            impact="Architecture"
            icon={<SparkIcon />}
            active
            score={previewDecision.architecture.fitScore}
            onClick={() => setStep(1)}
          />
        </div>
      ) : null}

      {step === 1 ? (
        <div className="program-list">
          {previewProgram.days.map((day) => (
            <article className="day-card" key={day.name}>
              <div className="day-header">
                <div>
                  <h3>{day.name}</h3>
                  <p>{day.type} · {day.targetMuscles.join(', ')}</p>
                </div>
                <span>{day.exercises.length} slots</span>
              </div>
              <div className="exercise-table">
                {day.exercises.map((slot) => (
                  <div className="exercise-row" key={`${day.name}-${slot.exercise.id}`}>
                    <strong>{slot.exercise.name}</strong>
                    <span>{slot.sets} x {slot.reps}</span>
                    <span>{slot.load} kg</span>
                    <small>{slot.note}</small>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {step === 2 ? (
        <div className="builder-stack">
          <Panel title="Current program">
            <div className="program-toolbar">
              <div>
                <strong>Version {savedProgram.version || previewProgram.version}</strong>
                <p className="muted">
                  {savedProgram.generatedAtIso
                    ? `Saved ${new Date(savedProgram.generatedAtIso).toLocaleString()}`
                    : 'No saved program yet.'}
                </p>
                {isStale ? <p className="warning-text">Inputs changed. Regenerate before the next session.</p> : null}
                <p className="muted">
                  Architecture: {previewDecision.architecture.resolved}. {previewDecision.architecture.reason}
                </p>
                <p className="muted">
                  Phase: {previewDecision.architecture.phase} · Fit {Math.round(previewDecision.architecture.fitScore)}%
                </p>
                {previewDecision.architecture.switchRecommendation ? (
                  <p className="warning-text">{previewDecision.architecture.switchRecommendation}</p>
                ) : null}
                {saveState === 'saved' ? <p className="success-text">Program saved.</p> : null}
                {saveState === 'error' ? <p className="error-text">Program save failed.</p> : null}
              </div>
              <Link className="primary-action secondary hero-link" to="/workout">
                Open workout
              </Link>
            </div>
          </Panel>
          <div className="program-list">
            {visibleProgram.days.map((day) => (
              <article className="day-card" key={day.name}>
                <div className="day-header">
                  <div>
                    <h3>{day.name}</h3>
                    <p>{day.type} day</p>
                  </div>
                  <span>{day.exercises.length} exercises</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </WizardShell>
  )
}
