import { Link } from '@tanstack/react-router'
import { useDashboardUiStore } from '../features/dashboard/dashboardUiStore'
import { useResolvedTrainingState } from '../features/runtime/useResolvedTrainingState'
import { useActiveSessionQuery } from '../features/workout/sessionQueries'
import { PlayIcon, PulseIcon, SparkIcon } from '../components/icons'
import { DashboardSkeleton } from '../components/ui'
import { SystemMap } from '../components/SystemVisuals'

export function DashboardPage() {
  const resolved = useResolvedTrainingState()
  const activeSession = useActiveSessionQuery()
  const { dismissedBanners, dismissBanner } = useDashboardUiStore()

  if (resolved.isLoading || activeSession.isLoading) {
    return <DashboardSkeleton />
  }

  if (resolved.hasError) {
    return (
      <section className="screen-hero">
        <div>
          <span>Setup</span>
          <h2>Create your training setup</h2>
          <p>Profile or gym setup is not available yet. Start with onboarding.</p>
        </div>
        <Link className="primary-action hero-link" to="/onboarding">
          Start setup
        </Link>
      </section>
    )
  }

  const programReady = Boolean(resolved.program?.days.length)
  const active = activeSession.data
  const nextAction = activeSession.data
    ? {
        title: 'Resume workout',
        text: `${active?.dayName ?? 'Active session'} · started ${new Date(active?.startedAtIso ?? '').toLocaleTimeString()}`,
        to: '/workout',
        button: 'Resume',
        icon: <PlayIcon />,
      }
    : programReady
    ? {
        title: 'Train today',
        text: resolved.program?.days[0]?.name ?? 'Open workout',
        to: '/workout',
        button: 'Open workout',
        icon: <PulseIcon />,
      }
    : {
        title: 'Generate your program',
        text: 'Save a current program before starting a session.',
        to: '/program',
        button: 'Generate program',
        icon: <SparkIcon />,
      }
  const engine = resolved.runtime.decision
  const signals = resolved.runtime.warnings
  const showProgramBanner = !programReady && !dismissedBanners.includes('missing-program')
  const todayDecision = engine.recovery.action
  const decisionLabel =
    todayDecision === 'train'
      ? 'Train'
      : todayDecision === 'light session'
      ? 'Light'
      : todayDecision === 'deload'
      ? 'Deload'
      : 'Rest'
  const primaryDirective =
    todayDecision === 'train'
      ? `Start with ${resolved.program?.days[0]?.targetMuscles[0] ?? 'the first major lift'}`
      : todayDecision === 'light session'
      ? 'Reduce load and keep the session controlled'
      : todayDecision === 'deload'
      ? 'Cut volume before pushing progression'
      : 'Do not force a heavy session today'

  return (
    <div className="dashboard-control">
      {showProgramBanner ? (
        <div className="inline-banner">
          <strong>No saved program</strong>
          <span>Generate one current plan before logging sessions.</span>
          <button type="button" onClick={() => dismissBanner('missing-program')}>
            Dismiss
          </button>
        </div>
      ) : null}

      <section className="control-console">
        <div className="decision-console">
          <span>Today decision</span>
          <h2>{decisionLabel}</h2>
          <p>{primaryDirective}</p>
          <Link className="primary-action hero-link" to={nextAction.to}>
            {nextAction.icon}
            {nextAction.button}
          </Link>
        </div>
        <div className="state-rack">
          <StateGauge label="Readiness" value={engine.state.readiness} detail={engine.lifestyle.type} tone="mint" />
          <StateGauge label="Fatigue" value={engine.state.fatigue} detail={engine.priority.top} tone="amber" />
          <StateGauge label="Confidence" value={resolved.runtime.confidence.system * 100} detail="decision trust" tone="blue" />
          <StateGauge label="Program fit" value={engine.architecture.fitScore} detail={engine.architecture.phase} tone="mint" />
        </div>
      </section>

      <div className="control-grid">
        <SystemMap
          title="Runtime state"
          decision={decisionLabel}
          subtitle={engine.schedule}
          nodes={[
            { id: 'readiness', label: 'Ready', value: `${Math.round(engine.state.readiness)}%`, score: engine.state.readiness, tone: 'mint' },
            { id: 'fatigue', label: 'Fatigue', value: `${Math.round(engine.state.fatigue)}%`, score: engine.state.fatigue, tone: 'amber' },
            { id: 'recovery', label: 'Recover', value: `${Math.round(engine.state.recovery)}%`, score: engine.state.recovery, tone: 'blue' },
            { id: 'gym', label: 'Gym', value: engine.gym.densityLabel, score: 100 - engine.gym.density, tone: engine.gym.density > 65 ? 'amber' : 'mint' },
            { id: 'fit', label: 'Fit', value: `${Math.round(engine.architecture.fitScore)}%`, score: engine.architecture.fitScore, tone: 'mint' },
            { id: 'body', label: 'Body', value: `${Math.round(engine.body.confidence * 100)}%`, score: engine.body.confidence * 100, tone: engine.body.confidence < 0.55 ? 'amber' : 'blue' },
          ]}
        />

        <section className="signal-stream">
          <div>
            <span>Primary action</span>
            <h3>{nextAction.title}</h3>
            <p>{nextAction.text}</p>
          </div>
          <ul>
            {[engine.architecture.reason, ...engine.recovery.reasons, ...engine.gym.actions, ...signals].slice(0, 6).map((signal, index) => (
              <li key={`${signal}-${index}`}>{signal}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

function StateGauge({
  label,
  value,
  detail,
  tone,
}: {
  label: string
  value: number
  detail: string
  tone: 'mint' | 'blue' | 'amber'
}) {
  const safeValue = Math.max(0, Math.min(100, value))

  return (
    <div className={`state-gauge ${tone}`}>
      <span>{label}</span>
      <strong>{Math.round(safeValue)}</strong>
      <i><b style={{ height: `${safeValue}%` }} /></i>
      <small>{detail}</small>
    </div>
  )
}
