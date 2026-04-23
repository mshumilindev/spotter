import type { ReactNode } from 'react'
import type { Muscle, ProgramArchitecture } from '../domain/types'

type Tone = 'mint' | 'blue' | 'amber' | 'red'

export type SystemMapNode = {
  id: string
  label: string
  value: string
  score: number
  tone?: Tone
}

export function SystemMap({
  title,
  decision,
  subtitle,
  nodes,
}: {
  title: string
  decision: string
  subtitle: string
  nodes: SystemMapNode[]
}) {
  const slots = [
    { x: 86, y: 54 },
    { x: 314, y: 54 },
    { x: 346, y: 166 },
    { x: 200, y: 222 },
    { x: 54, y: 166 },
    { x: 200, y: 28 },
  ]
  const visibleNodes = nodes.slice(0, slots.length)
  const centerValue = decision.length > 14 ? 'Resolved' : decision

  return (
    <section className="system-map" aria-label={title}>
      <div className="system-map-copy">
        <span>{title}</span>
        <strong>{decision}</strong>
        <p>{subtitle}</p>
      </div>
      <svg viewBox="0 0 400 260" role="img">
        <defs>
          <radialGradient id="system-core-glow" cx="50%" cy="50%" r="58%">
            <stop offset="0%" stopColor="rgba(39,242,197,0.36)" />
            <stop offset="100%" stopColor="rgba(39,242,197,0)" />
          </radialGradient>
        </defs>
        <rect x="18" y="18" width="364" height="224" rx="16" className="system-map-frame" />
        <circle cx="200" cy="132" r="78" className="system-map-orbit" />
        <circle cx="200" cy="132" r="44" fill="url(#system-core-glow)" />
        <g className="system-map-core">
          <circle cx="200" cy="132" r="38" />
          <text x="200" y="126" textAnchor="middle">Decision</text>
          <text x="200" y="146" textAnchor="middle">{centerValue}</text>
        </g>

        {visibleNodes.map((node, index) => {
          const slot = slots[index]
          const width = 78
          const level = Math.max(8, Math.min(62, (node.score / 100) * 62))

          return (
            <g className={`system-map-node ${node.tone ?? 'mint'}`} key={node.id}>
              <line x1={slot.x} y1={slot.y} x2="200" y2="132" />
              <rect x={slot.x - width / 2} y={slot.y - 22} width={width} height="44" rx="10" />
              <rect x={slot.x - 28} y={slot.y + 14} width="56" height="4" rx="2" className="node-track" />
              <rect x={slot.x - 28} y={slot.y + 14} width={level} height="4" rx="2" className="node-value" />
              <text x={slot.x} y={slot.y - 3} textAnchor="middle">{node.label}</text>
              <text x={slot.x} y={slot.y + 11} textAnchor="middle">{node.value}</text>
            </g>
          )
        })}
      </svg>
    </section>
  )
}

export function SignalOption({
  title,
  description,
  impact,
  score,
  active,
  icon,
  onClick,
  onPreview,
  onPreviewEnd,
}: {
  title: string
  description: string
  impact: string
  score: number
  active: boolean
  icon?: ReactNode
  onClick: () => void
  onPreview?: () => void
  onPreviewEnd?: () => void
}) {
  const value = Math.max(0, Math.min(score, 100))

  return (
    <button
      className={active ? 'signal-option active' : 'signal-option'}
      type="button"
      onClick={onClick}
      onMouseEnter={onPreview}
      onMouseLeave={onPreviewEnd}
      onFocus={onPreview}
      onBlur={onPreviewEnd}
    >
      <span className="signal-option-icon">{icon}</span>
      <span className="signal-option-main">
        <strong>{title}</strong>
        <small>{description}</small>
        <span className="signal-impact">{impact}</span>
      </span>
      <span className="signal-score">
        <em>{Math.round(value)}</em>
        <i>
          <b style={{ width: `${value}%` }} />
        </i>
      </span>
    </button>
  )
}

export type ArchitectureMatrixOption = {
  value: ProgramArchitecture
  title: string
  score: number
  reasons: string[]
  load: string
  recovery: string
}

export function DecisionMatrix({
  options,
  selected,
  onSelect,
}: {
  options: ArchitectureMatrixOption[]
  selected: ProgramArchitecture
  onSelect: (value: ProgramArchitecture) => void
}) {
  const selectedOption = options.find((option) => option.value === selected) ?? options[0]

  return (
    <section className="decision-matrix">
      <div className="matrix-list">
        {options.map((option) => (
          <button
            className={option.value === selected ? 'matrix-row active' : 'matrix-row'}
            key={option.value}
            type="button"
            onClick={() => onSelect(option.value)}
          >
            <span className="matrix-title">{option.title}</span>
            <span className="matrix-bars">
              <i style={{ width: `${option.score}%` }} />
            </span>
            <strong>{Math.round(option.score)}%</strong>
          </button>
        ))}
      </div>
      <div className="matrix-detail">
        <span>Recommended logic</span>
        <h3>{selectedOption.title}</h3>
        <div className="matrix-metrics">
          <p><strong>{selectedOption.recovery}</strong><small>Recovery fit</small></p>
          <p><strong>{selectedOption.load}</strong><small>Load shape</small></p>
        </div>
        <ul>
          {selectedOption.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function BodyMap({
  weakMuscles,
  confidence,
}: {
  weakMuscles: Muscle[]
  confidence: number
}) {
  const weak = new Set(weakMuscles)
  const fillFor = (muscle: Muscle) => (weak.has(muscle) ? 'body-weak' : 'body-ok')

  return (
    <section className="body-map-panel">
      <svg className="body-map" viewBox="0 0 360 260" role="img" aria-label="Body signal map">
        <g className="body-figure" transform="translate(70 18)">
          <circle cx="55" cy="18" r="15" className="body-neutral" />
          <rect x="35" y="38" width="40" height="66" rx="16" className={fillFor('chest')} />
          <rect x="24" y="45" width="18" height="58" rx="9" className={fillFor('shoulders')} />
          <rect x="68" y="45" width="18" height="58" rx="9" className={fillFor('shoulders')} />
          <rect x="12" y="98" width="24" height="64" rx="11" className={fillFor('biceps')} />
          <rect x="74" y="98" width="24" height="64" rx="11" className={fillFor('triceps')} />
          <rect x="38" y="106" width="34" height="44" rx="12" className={fillFor('core')} />
          <rect x="33" y="150" width="24" height="78" rx="12" className={fillFor('legs')} />
          <rect x="61" y="150" width="24" height="78" rx="12" className={fillFor('legs')} />
        </g>
        <g className="body-figure" transform="translate(200 18)">
          <circle cx="55" cy="18" r="15" className="body-neutral" />
          <rect x="34" y="38" width="42" height="72" rx="17" className={fillFor('back')} />
          <rect x="20" y="47" width="22" height="54" rx="10" className={fillFor('shoulders')} />
          <rect x="70" y="47" width="22" height="54" rx="10" className={fillFor('shoulders')} />
          <rect x="17" y="102" width="21" height="62" rx="10" className={fillFor('triceps')} />
          <rect x="72" y="102" width="21" height="62" rx="10" className={fillFor('biceps')} />
          <rect x="33" y="150" width="24" height="78" rx="12" className={fillFor('legs')} />
          <rect x="61" y="150" width="24" height="78" rx="12" className={fillFor('legs')} />
        </g>
      </svg>
      <div className="body-map-legend">
        <span><i className="body-weak" />Weak / priority</span>
        <span><i className="body-ok" />Normal load</span>
        <strong>Confidence {Math.round(confidence * 100)}%</strong>
      </div>
    </section>
  )
}
