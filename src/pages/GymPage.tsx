import { useEffect, useState } from 'react'
import { allEquipment } from '../domain/constants'
import { defaultGymPatterns, defaultGymSetup } from '../domain/defaults'
import type { Equipment } from '../domain/types'
import { gymIntelligenceEngine } from '../engines/spotterEngine'
import { useGymPageStore } from '../features/gym/gymPageStore'
import {
  useGymPatternsQuery,
  useGymSetupQuery,
  useSaveGymPatternsMutation,
  useSaveGymSetupMutation,
} from '../features/gym/gymQueries'
import { BarbellIcon, DumbbellIcon, MachineIcon, SaveIcon } from '../components/icons'
import { WizardShell, WizardSkeleton } from '../components/ui'
import { SignalOption, SystemMap } from '../components/SystemVisuals'
import { useT } from '../i18n/useT'

const toggleList = <T extends string>(value: T, list: T[]) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value]

export function GymPage() {
  const t = useT()
  const setup = useGymSetupQuery()
  const patterns = useGymPatternsQuery()
  const store = useGymPageStore()
  const saveSetup = useSaveGymSetupMutation()
  const savePatterns = useSaveGymPatternsMutation()
  const [step, setStep] = useState(0)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  useEffect(() => {
    if (!setup.isLoading && !patterns.isLoading && !store.hasLoaded) {
      store.hydrate(setup.data ?? defaultGymSetup, patterns.data ?? defaultGymPatterns)
    }
  }, [patterns.data, patterns.isLoading, setup.data, setup.isLoading, store])

  if ((setup.isLoading || patterns.isLoading) && !store.hasLoaded) return <WizardSkeleton />
  if (!store.setupDraft || !store.patternsDraft) return <WizardSkeleton />

  const setupDraft = store.setupDraft
  const patternsDraft = store.patternsDraft
  const steps = ['Time', 'Equipment', 'Crowd', 'Notes']
  const intelligence = gymIntelligenceEngine({
    hour: setupDraft.trainingHour,
    crowd: setupDraft.crowd,
    unavailable: setupDraft.unavailable,
    feedback: `${setupDraft.feedback} ${patternsDraft.notes}`,
  })
  const saveAll = () => {
    setSaveState('saving')
    Promise.all([
      saveSetup.mutateAsync(setupDraft),
      savePatterns.mutateAsync(patternsDraft),
    ])
      .then(() => {
        store.hydrate(setupDraft, patternsDraft)
        setSaveState('saved')
      })
      .catch(() => setSaveState('error'))
  }

  return (
    <WizardShell
      steps={steps}
      activeStep={step}
      title={step === 0 ? t('gymTitle') : steps[step]}
      subtitle={intelligence.actions[0]}
      backLabel={t('back')}
      nextLabel={step === steps.length - 1 ? t('saveGym') : t('next')}
      onBack={step > 0 ? () => setStep((current) => current - 1) : undefined}
      onNext={step === steps.length - 1 ? saveAll : () => setStep((current) => current + 1)}
      nextDisabled={saveState === 'saving'}
    >
      <SystemMap
        title="Gym intelligence map"
        decision={intelligence.densityLabel}
        subtitle={intelligence.actions[0]}
        nodes={[
          { id: 'hour', label: 'Hour', value: `${setupDraft.trainingHour}:00`, score: (setupDraft.trainingHour / 23) * 100, tone: 'blue' },
          { id: 'crowd', label: 'Crowd', value: `${setupDraft.crowd}%`, score: setupDraft.crowd, tone: setupDraft.crowd > 65 ? 'amber' : 'mint' },
          { id: 'open', label: 'Open', value: `${allEquipment.length - setupDraft.unavailable.length}`, score: Math.max(0, 100 - setupDraft.unavailable.length * 12), tone: 'mint' },
          { id: 'upper', label: 'Upper', value: `${Math.round(intelligence.muscleUsage.chest)}%`, score: intelligence.muscleUsage.chest, tone: 'blue' },
          { id: 'legs', label: 'Legs', value: `${Math.round(intelligence.muscleUsage.legs)}%`, score: intelligence.muscleUsage.legs, tone: 'amber' },
          { id: 'fit', label: 'Fit', value: `${Math.round(Math.max(24, 100 - intelligence.density))}%`, score: Math.max(24, 100 - intelligence.density), tone: 'mint' },
        ]}
      />

      {step === 0 ? (
        <div className="builder-number wide">
          <span>Training hour</span>
          <strong>{setupDraft.trainingHour}:00</strong>
          <input
            type="range"
            min={5}
            max={23}
            value={setupDraft.trainingHour}
            onChange={(event) => store.patchSetupDraft({ trainingHour: Number(event.target.value) })}
          />
        </div>
      ) : null}

      {step === 1 ? (
        <div className="signal-option-grid compact">
          {allEquipment.map((item) => (
            <SignalOption
              key={item}
              title={item}
              description={setupDraft.unavailable.includes(item) ? 'Removed from exercise selection.' : 'Available for substitutions and planning.'}
              impact={setupDraft.unavailable.includes(item) ? 'Substitute automatically' : 'Primary equipment'}
              icon={equipmentIcon(item)}
              active={!setupDraft.unavailable.includes(item)}
              score={setupDraft.unavailable.includes(item) ? 18 : 86}
              onClick={() =>
                store.patchSetupDraft({
                  unavailable: toggleList(item, setupDraft.unavailable),
                })
              }
            />
          ))}
        </div>
      ) : null}

      {step === 2 ? (
        <div className="builder-stack">
          <div className="builder-number wide">
            <span>Crowd estimate</span>
            <strong>{setupDraft.crowd}%</strong>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={setupDraft.crowd}
              onChange={(event) => store.patchSetupDraft({ crowd: Number(event.target.value) })}
            />
          </div>
          <div className="heatline">
            {Array.from({ length: 12 }).map((_, index) => {
              const hour = 8 + index
              const intensity = Math.min(100, Math.max(12, setupDraft.crowd + (hour >= 17 ? 20 : hour >= 11 ? 8 : -10)))
              return <span key={hour} style={{ opacity: 0.25 + intensity / 140 }}>{hour}</span>
            })}
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="builder-stack">
          <label className="field">
            <span>Gym note</span>
            <textarea value={setupDraft.feedback} onChange={(event) => store.patchSetupDraft({ feedback: event.target.value })} />
          </label>
          <label className="field">
            <span>Pattern notes</span>
            <textarea
              value={patternsDraft.notes}
              onChange={(event) => store.patchPatternsDraft({ notes: event.target.value, updatedAtIso: new Date().toISOString() })}
            />
          </label>
        </div>
      ) : null}

      {saveState === 'saved' ? <p className="status-line"><SaveIcon /> {t('saved')}</p> : null}
      {saveState === 'error' ? <p className="error-text">Save failed.</p> : null}
    </WizardShell>
  )
}

function equipmentIcon(item: Equipment) {
  if (item === 'barbell' || item === 'rack') return <BarbellIcon />
  if (item === 'machines' || item === 'cables' || item === 'cardio') return <MachineIcon />
  return <DumbbellIcon />
}
