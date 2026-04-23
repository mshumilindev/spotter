import { scaleBand, scaleLinear } from 'd3-scale'

type WizardInfographicProps = {
  title: string
  values: Array<{
    label: string
    value: number
    tone?: 'mint' | 'blue' | 'amber'
  }>
}

const toneColor = {
  mint: 'var(--accent)',
  blue: 'var(--blue)',
  amber: 'var(--warning)',
}

export function WizardInfographic({ title, values }: WizardInfographicProps) {
  const safeValues = values.length ? values : [{ label: 'ready', value: 50, tone: 'mint' as const }]
  const x = scaleBand()
    .domain(safeValues.map((item) => item.label))
    .range([22, 498])
    .padding(0.36)
  const y = scaleLinear().domain([0, 100]).range([124, 24])

  return (
    <section className="wizard-infographic" aria-label={title}>
      <div className="wizard-infographic-copy">
        <span>System map</span>
        <strong>{title}</strong>
        <p>{safeValues.map((item) => `${item.label}: ${Math.round(item.value)}%`).join(' / ')}</p>
      </div>
      <svg viewBox="0 0 520 160" role="img">
        <g>
          {[0, 25, 50, 75, 100].map((tick) => (
            <line key={tick} x1="22" x2="498" y1={y(tick)} y2={y(tick)} className="wizard-grid-line" />
          ))}
          {safeValues.map((point) => {
            const width = x.bandwidth()
            const barX = x(point.label) ?? 0
            const barValue = Math.min(Math.max(point.value, 0), 100)
            const barY = y(barValue)
            return (
              <g key={point.label}>
                <rect
                  x={barX}
                  y={barY}
                  width={width}
                  height={124 - barY}
                  rx="5"
                  fill={toneColor[point.tone ?? 'mint']}
                  opacity="0.82"
                />
                <text x={barX + width / 2} y={barY - 7} textAnchor="middle">{Math.round(barValue)}</text>
                <text x={barX + width / 2} y="146" textAnchor="middle">{point.label}</text>
              </g>
            )
          })}
          {safeValues.map((point, index) => {
            const width = x.bandwidth()
            const cx = (x(point.label) ?? 0) + width / 2
            const cy = y(Math.min(Math.max(point.value, 0), 100))
            const next = safeValues[index + 1]
            if (!next) return null
            const nextCx = (x(next.label) ?? 0) + width / 2
            const nextCy = y(Math.min(Math.max(next.value, 0), 100))
            return (
              <line
                key={`${point.label}-${next.label}`}
                x1={cx}
                y1={cy}
                x2={nextCx}
                y2={nextCy}
                className="wizard-signal-line"
              />
            )
          })}
        </g>
      </svg>
    </section>
  )
}
