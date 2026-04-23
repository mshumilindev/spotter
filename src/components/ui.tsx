import type { ReactNode } from 'react'
import { arc } from 'd3-shape'

export function WizardShell({
  steps,
  activeStep,
  title,
  subtitle,
  children,
  onBack,
  onNext,
  nextLabel = 'Next',
  backLabel = 'Back',
  nextDisabled = false,
}: {
  steps: string[]
  activeStep: number
  title: string
  subtitle: string
  children: ReactNode
  onBack?: () => void
  onNext?: () => void
  nextLabel?: string
  backLabel?: string
  nextDisabled?: boolean
}) {
  return (
    <div className="wizard-shell">
      <aside className="wizard-steps">
        {steps.map((step, index) => (
          <div className={index === activeStep ? 'wizard-step active' : 'wizard-step'} key={step}>
            <span>{String(index + 1).padStart(2, '0')}</span>
            <strong>{step}</strong>
          </div>
        ))}
      </aside>
      <section className="wizard-stage">
        <div className="wizard-header">
          <span>{steps[activeStep]}</span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <div className="wizard-body">{children}</div>
        <div className="wizard-actions">
          {onBack ? (
            <button className="primary-action secondary" type="button" onClick={onBack}>
              {backLabel}
            </button>
          ) : <span />}
          {onNext ? (
            <button className="primary-action" type="button" disabled={nextDisabled} onClick={onNext}>
              {nextLabel}
            </button>
          ) : null}
        </div>
      </section>
    </div>
  )
}

export function OptionCard({
  title,
  text,
  icon,
  active,
  onClick,
  value,
}: {
  title: string
  text?: string
  icon?: ReactNode
  active: boolean
  onClick: () => void
  value?: number
}) {
  const score = Math.min(Math.max(value ?? (active ? 82 : 42), 0), 100)
  const ring = arc()({
    innerRadius: 22,
    outerRadius: 28,
    startAngle: 0,
    endAngle: (score / 100) * Math.PI * 2,
  })

  return (
    <button className={active ? 'option-card active' : 'option-card'} type="button" onClick={onClick}>
      <span className="option-card-visual">
        <svg viewBox="0 0 72 72" aria-hidden="true">
          <circle cx="36" cy="36" r="28" className="option-ring-track" />
          <g transform="translate(36 36)">{ring ? <path d={ring} className="option-ring-value" /> : null}</g>
          <text x="36" y="41" textAnchor="middle">{Math.round(score)}</text>
        </svg>
      </span>
      <span className="option-card-copy">
        <span className="option-card-title">
          {icon ? <span className="option-icon">{icon}</span> : null}
          <strong>{title}</strong>
        </span>
        {text ? <small>{text}</small> : null}
      </span>
    </button>
  )
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function NumberField({
  label,
  suffix,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  suffix: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  return (
    <Field label={label}>
      <div className="number-field">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <span>{suffix}</span>
      </div>
    </Field>
  )
}

export function ChipGroup<T extends string>({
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
    <div className="chip-group">
      <p>{label}</p>
      <div>
        {values.map((value) => (
          <button
            className={selected.includes(value) ? 'chip active' : 'chip'}
            key={value}
            type="button"
            onClick={() => onToggle(value)}
          >
            {value}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Metric({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: 'green' | 'amber' | 'red' | 'blue'
}) {
  return (
    <div className={`metric ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export function ReasonList({ items }: { items: string[] }) {
  return (
    <ul className="reason-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

export function SkeletonBlock({ rows = 3 }: { rows?: number }) {
  return (
    <div className="skeleton-block" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <span key={index} />
      ))}
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="workspace single">
      <section className="screen-hero skeleton-hero">
        <SkeletonBlock rows={3} />
      </section>
      <div className="decision-grid">
        <SkeletonBlock rows={2} />
        <SkeletonBlock rows={2} />
        <SkeletonBlock rows={2} />
        <SkeletonBlock rows={2} />
      </div>
      <Panel title=" ">
        <SkeletonBlock rows={4} />
      </Panel>
    </div>
  )
}

export function WizardSkeleton() {
  return (
    <div className="wizard-shell">
      <aside className="wizard-steps">
        <SkeletonBlock rows={5} />
      </aside>
      <section className="wizard-stage">
        <SkeletonBlock rows={3} />
        <div className="option-grid three">
          <SkeletonBlock rows={3} />
          <SkeletonBlock rows={3} />
          <SkeletonBlock rows={3} />
        </div>
        <div className="wizard-actions">
          <SkeletonBlock rows={1} />
          <SkeletonBlock rows={1} />
        </div>
      </section>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="dashboard-grid">
      <section className="action-hero skeleton-hero">
        <SkeletonBlock rows={3} />
      </section>
      <div className="decision-grid">
        <SkeletonBlock rows={2} />
        <SkeletonBlock rows={2} />
        <SkeletonBlock rows={2} />
        <SkeletonBlock rows={2} />
      </div>
      <Panel title=" ">
        <SkeletonBlock rows={2} />
      </Panel>
    </div>
  )
}

export function WorkoutSkeleton() {
  return (
    <div className="workspace single">
      <Panel title=" ">
        <SkeletonBlock rows={2} />
      </Panel>
      <Panel title=" ">
        <SkeletonBlock rows={5} />
      </Panel>
      <Panel title=" ">
        <SkeletonBlock rows={4} />
      </Panel>
    </div>
  )
}

export function ProgramSkeleton() {
  return <WizardSkeleton />
}

export function InsightsSkeleton() {
  return (
    <div className="workspace single">
      <Panel title=" ">
        <div className="grid two">
          <SkeletonBlock rows={2} />
          <SkeletonBlock rows={2} />
          <SkeletonBlock rows={2} />
          <SkeletonBlock rows={2} />
        </div>
      </Panel>
      <Panel title=" ">
        <div className="decision-grid">
          <SkeletonBlock rows={2} />
          <SkeletonBlock rows={2} />
          <SkeletonBlock rows={2} />
          <SkeletonBlock rows={2} />
        </div>
      </Panel>
    </div>
  )
}
