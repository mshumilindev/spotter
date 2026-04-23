import { useEffect, useState, type ReactNode } from 'react'
import { muscles, movements } from '../domain/constants'
import { defaultProfileCore, defaultProfilePreferences } from '../domain/defaults'
import { exerciseLibrary } from '../domain/exercises'
import type { Goal, Level, Mode, ProgramArchitecture } from '../domain/types'
import { useProfilePageStore } from '../features/profile/profilePageStore'
import {
  useProfileCoreQuery,
  useProfilePreferencesQuery,
  useSaveProfileCoreMutation,
  useSaveProfilePreferencesMutation,
} from '../features/profile/profileQueries'
import { DumbbellIcon, PulseIcon, RecoveryIcon, SaveIcon, SparkIcon } from '../components/icons'
import { WizardShell, WizardSkeleton } from '../components/ui'
import { DecisionMatrix, SignalOption, SystemMap, type ArchitectureMatrixOption } from '../components/SystemVisuals'
import { useT } from '../i18n/useT'

const toggleList = <T extends string>(value: T, list: T[]) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value]

export function OnboardingPage() {
  const t = useT()
  const core = useProfileCoreQuery()
  const preferences = useProfilePreferencesQuery()
  const store = useProfilePageStore()
  const saveCore = useSaveProfileCoreMutation()
  const savePreferences = useSaveProfilePreferencesMutation()
  const [step, setStep] = useState(0)
  const [previewGoal, setPreviewGoal] = useState<Goal | null>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  useEffect(() => {
    if (!core.isLoading && !preferences.isLoading && !store.hasLoaded) {
      store.hydrate(core.data ?? defaultProfileCore, preferences.data ?? defaultProfilePreferences)
    }
  }, [core.data, core.isLoading, preferences.data, preferences.isLoading, store])

  if ((core.isLoading || preferences.isLoading) && !store.hasLoaded) return <WizardSkeleton />
  if (!store.coreDraft || !store.preferencesDraft) return <WizardSkeleton />

  const coreDraft = store.coreDraft
  const preferencesDraft = store.preferencesDraft
  const visibleGoal = previewGoal ?? coreDraft.goal
  const coreDirty = JSON.stringify(coreDraft) !== JSON.stringify(store.coreSnapshot)
  const preferencesDirty = JSON.stringify(preferencesDraft) !== JSON.stringify(store.preferencesSnapshot)
  const steps = ['Goal', 'Schedule', 'Mode', 'Architecture', 'Focus', 'Constraints']
  const architectureMatrix = buildArchitectureMatrix(coreDraft.frequency, preferencesDraft.focusMuscles.length, coreDraft.goal)
  const architectureScore =
    architectureMatrix.find((option) => option.value === preferencesDraft.architecture)?.score ?? 70
  const goalSignal = goalOptions.find((option) => option.value === visibleGoal) ?? goalOptions[0]
  const saveAll = () => {
    setSaveState('saving')
    Promise.all([
      saveCore.mutateAsync(coreDraft),
      savePreferences.mutateAsync(preferencesDraft),
    ])
      .then(() => {
        store.hydrate(coreDraft, preferencesDraft)
        setSaveState('saved')
      })
      .catch(() => setSaveState('error'))
  }

  return (
    <WizardShell
      steps={steps}
      activeStep={step}
      title={step === 0 ? t('profileTitle') : steps[step]}
      subtitle={coreDirty || preferencesDirty ? t('unsaved') : t('upToDate')}
      backLabel={t('back')}
      nextLabel={step === steps.length - 1 ? t('saveProfile') : t('next')}
      onBack={step > 0 ? () => setStep((current) => current - 1) : undefined}
      onNext={step === steps.length - 1 ? saveAll : () => setStep((current) => current + 1)}
      nextDisabled={saveState === 'saving'}
    >
      <SystemMap
        title="Training system map"
        decision={`${goalSignal.title} / ${architectureLabel(preferencesDraft.architecture)}`}
        subtitle={`Current build favors ${goalSignal.impact.toLowerCase()} with ${coreDraft.frequency} days and ${coreDraft.sessionMinutes} min sessions.`}
        nodes={[
          { id: 'goal', label: 'Goal', value: goalSignal.title, score: goalSignal.score, tone: 'mint' },
          { id: 'frequency', label: 'Freq', value: `${coreDraft.frequency}d`, score: (coreDraft.frequency / 6) * 100, tone: 'blue' },
          { id: 'time', label: 'Time', value: `${coreDraft.sessionMinutes}m`, score: (coreDraft.sessionMinutes / 90) * 100, tone: 'blue' },
          { id: 'recovery', label: 'Recovery', value: coreDraft.frequency > 4 ? 'tight' : 'stable', score: coreDraft.frequency > 4 ? 56 : 82, tone: coreDraft.frequency > 4 ? 'amber' : 'mint' },
          { id: 'focus', label: 'Focus', value: `${preferencesDraft.focusMuscles.length}`, score: Math.min(preferencesDraft.focusMuscles.length * 18, 100), tone: 'amber' },
          { id: 'fit', label: 'Fit', value: `${Math.round(architectureScore)}%`, score: architectureScore, tone: 'mint' },
        ]}
      />

      {step === 0 ? (
        <div className="signal-option-grid">
          {goalOptions.map((option) => (
            <SignalOption
              key={option.value}
              title={option.title}
              description={option.text}
              impact={option.impact}
              icon={option.icon}
              active={coreDraft.goal === option.value}
              score={option.score}
              onClick={() => store.patchCoreDraft({ goal: option.value })}
              onPreview={() => setPreviewGoal(option.value)}
              onPreviewEnd={() => setPreviewGoal(null)}
            />
          ))}
        </div>
      ) : null}

      {step === 1 ? (
        <div className="builder-duo">
          <BuilderNumber
            label="Days per week"
            value={coreDraft.frequency}
            min={2}
            max={6}
            onChange={(frequency) => store.patchCoreDraft({ frequency })}
          />
          <BuilderNumber
            label="Session minutes"
            value={coreDraft.sessionMinutes}
            min={35}
            max={90}
            step={5}
            onChange={(sessionMinutes) => store.patchCoreDraft({ sessionMinutes })}
          />
        </div>
      ) : null}

      {step === 2 ? (
        <div className="builder-stack">
          <section className="builder-section">
            <div className="builder-section-header">
              <span>Program mode</span>
              <p>Choose who controls the structure of the plan.</p>
            </div>
            <div className="signal-option-grid compact">
              {modeOptions.map((option) => (
                <SignalOption
                  key={option.value}
                  title={option.title}
                  description={option.text}
                  impact={option.impact}
                  icon={<SparkIcon />}
                  active={preferencesDraft.mode === option.value}
                  score={option.score}
                  onClick={() => store.patchPreferencesDraft({ mode: option.value })}
                />
              ))}
            </div>
          </section>

          <section className="builder-section">
            <div className="builder-section-header">
              <span>Training level</span>
              <p>Set the starting progression and fatigue tolerance.</p>
            </div>
            <div className="signal-option-grid compact">
              {levelOptions.map((option) => (
                <SignalOption
                  key={option.value}
                  title={option.title}
                  description={option.text}
                  impact={option.impact}
                  icon={<PulseIcon />}
                  active={coreDraft.level === option.value}
                  score={option.score}
                  onClick={() => store.patchCoreDraft({ level: option.value })}
                />
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {step === 3 ? (
        <DecisionMatrix
          options={architectureMatrix}
          selected={preferencesDraft.architecture}
          onSelect={(architecture) => store.patchPreferencesDraft({ architecture })}
        />
      ) : null}

      {step === 4 ? (
        <div className="muscle-selector">
          {muscles.map((muscle) => (
            <button
              className={preferencesDraft.focusMuscles.includes(muscle) ? 'muscle-tile active' : 'muscle-tile'}
              key={muscle}
              type="button"
              onClick={() =>
                store.patchPreferencesDraft({
                  focusMuscles: toggleList(muscle, preferencesDraft.focusMuscles),
                })
              }
            >
              <DumbbellIcon />
              <strong>{muscle}</strong>
            </button>
          ))}
        </div>
      ) : null}

      {step === 5 ? (
        <div className="builder-stack">
          <TileSelector
            label="Injuries"
            values={['shoulder', 'knee', 'lower back']}
            selected={preferencesDraft.injuries}
            onToggle={(injury) =>
              store.patchPreferencesDraft({
                injuries: toggleList(injury, preferencesDraft.injuries),
              })
            }
          />
          <TileSelector
            label="Movement restrictions"
            values={movements}
            selected={preferencesDraft.movementRestrictions}
            onToggle={(movement) =>
              store.patchPreferencesDraft({
                movementRestrictions: toggleList(movement, preferencesDraft.movementRestrictions),
              })
            }
          />
          <TileSelector
            label="Preferred exercises"
            values={exerciseLibrary.map((exercise) => exercise.id)}
            selected={preferencesDraft.preferredExercises}
            onToggle={(exercise) =>
              store.patchPreferencesDraft({
                preferredExercises: toggleList(exercise, preferencesDraft.preferredExercises),
              })
            }
          />
        </div>
      ) : null}

      {saveState === 'saved' ? <p className="status-line"><SaveIcon /> {t('saved')}</p> : null}
      {saveState === 'error' ? <p className="error-text">Save failed.</p> : null}
    </WizardShell>
  )
}

function BuilderNumber({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
}) {
  return (
    <div className="builder-number">
      <span>{label}</span>
      <strong>{value}</strong>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  )
}

function TileSelector<T extends string>({
  label,
  values,
  selected,
  onToggle,
}: {
  label: string
  values: readonly T[]
  selected: T[]
  onToggle: (value: T) => void
}) {
  return (
    <div className="tile-selector">
      <span>{label}</span>
      <div>
        {values.map((value) => (
          <button className={selected.includes(value) ? 'mini-tile active' : 'mini-tile'} key={value} type="button" onClick={() => onToggle(value)}>
            {value}
          </button>
        ))}
      </div>
    </div>
  )
}

const goalOptions: Array<{ value: Goal; title: string; text: string; impact: string; score: number; icon: ReactNode }> = [
  { value: 'strength', title: 'Strength', text: 'Heavy exposure with longer rest.', impact: 'Low reps / high load', score: 86, icon: <PulseIcon /> },
  { value: 'hypertrophy', title: 'Hypertrophy', text: 'Repeatable weekly volume.', impact: 'Balanced volume', score: 91, icon: <DumbbellIcon /> },
  { value: 'fat-loss', title: 'Fat loss', text: 'Density and conservative fatigue.', impact: 'High density', score: 78, icon: <RecoveryIcon /> },
  { value: 'recomposition', title: 'Recomposition', text: 'Strength work plus conditioning.', impact: 'Mixed stimulus', score: 82, icon: <SparkIcon /> },
]

const modeOptions: Array<{ value: Mode; title: string; text: string; impact: string; score: number }> = [
  { value: 'manual', title: 'Manual', text: 'You choose. Spotter validates.', impact: 'User-led structure', score: 62 },
  { value: 'auto', title: 'Auto', text: 'Generate a full plan.', impact: 'System builds once', score: 74 },
  { value: 'adaptive', title: 'Adaptive', text: 'Adjust as inputs change.', impact: 'Closed feedback loop', score: 92 },
]

const architectureOptions: Array<{ value: ProgramArchitecture; title: string; text: string }> = [
  { value: 'system-choice', title: 'System choice', text: 'Spotter chooses from recovery, history, and gym load.' },
  { value: 'full-body', title: 'Full body', text: 'Best for 2-3 days and flexible schedules.' },
  { value: 'upper-lower', title: 'Upper / Lower', text: 'Balanced 4-day structure with strong recovery fit.' },
  { value: 'push-pull-legs', title: 'Push Pull Legs', text: 'Higher frequency with clear movement focus.' },
  { value: 'classic-split', title: 'Classic split', text: 'Body-part emphasis with higher local volume.' },
  { value: 'specialization', title: 'Specialization', text: 'Extra priority work for weak or stalled areas.' },
]

const levelOptions: Array<{ value: Level; title: string; text: string; impact: string; score: number }> = [
  { value: 'beginner', title: 'Beginner', text: 'Simple progressions.', impact: 'Fewer moving parts', score: 76 },
  { value: 'intermediate', title: 'Intermediate', text: 'More volume control.', impact: 'Balanced adaptation', score: 86 },
  { value: 'advanced', title: 'Advanced', text: 'Higher fatigue tolerance.', impact: 'Higher complexity', score: 72 },
]

function architectureLabel(value: ProgramArchitecture) {
  return architectureOptions.find((option) => option.value === value)?.title ?? 'System choice'
}

function buildArchitectureMatrix(frequency: number, focusCount: number, goal: Goal): ArchitectureMatrixOption[] {
  const clamp = (value: number) => Math.max(38, Math.min(96, value))
  const specializationBoost = focusCount > 1 || goal === 'hypertrophy' ? 12 : 0

  return [
    {
      value: 'system-choice',
      title: 'System choice',
      score: clamp(78 + (frequency >= 3 ? 8 : 0)),
      recovery: 'adaptive',
      load: 'auto-balanced',
      reasons: ['Best when you want Spotter to resolve recovery, gym load, and focus conflicts.', 'Uses future history signals before changing structure.'],
    },
    {
      value: 'full-body',
      title: 'Full body',
      score: clamp(90 - Math.max(0, frequency - 3) * 9),
      recovery: frequency <= 3 ? 'high' : 'medium',
      load: 'distributed',
      reasons: ['Strong fit for 2-3 training days.', 'Keeps every major pattern active without local overload.'],
    },
    {
      value: 'upper-lower',
      title: 'Upper / Lower',
      score: clamp(64 + (frequency === 4 ? 22 : frequency === 3 ? 12 : 4)),
      recovery: frequency === 4 ? 'high' : 'medium',
      load: 'balanced',
      reasons: ['Matches four-day schedules with clean recovery spacing.', 'Works well when gym load is predictable.'],
    },
    {
      value: 'push-pull-legs',
      title: 'Push Pull Legs',
      score: clamp(52 + (frequency >= 5 ? 28 : frequency === 4 ? 12 : 0)),
      recovery: frequency >= 5 ? 'medium' : 'low',
      load: 'high frequency',
      reasons: ['Best when frequency is high enough to repeat the cycle.', 'Can create crowd conflicts on busy upper-body hours.'],
    },
    {
      value: 'classic-split',
      title: 'Classic split',
      score: clamp(48 + (frequency >= 5 ? 18 : 0) + specializationBoost / 2),
      recovery: 'local',
      load: 'body-part',
      reasons: ['Useful for local volume blocks.', 'Lower fit if adherence or recovery is unstable.'],
    },
    {
      value: 'specialization',
      title: 'Specialization',
      score: clamp(50 + specializationBoost + (frequency >= 4 ? 10 : 0)),
      recovery: focusCount ? 'targeted' : 'needs signal',
      load: 'priority biased',
      reasons: ['Best when focus muscles or body signals justify extra volume.', 'Spotter should rotate out when fatigue or plateau appears.'],
    },
  ]
}
