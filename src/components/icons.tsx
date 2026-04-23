import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const base = (props: IconProps) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...props,
})

export function DumbbellIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" />
    </svg>
  )
}

export function BarbellIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 8v8M6 6v12M18 6v12M21 8v8M6 12h12" />
    </svg>
  )
}

export function MachineIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 20V6h12v14M8 6V3h8v3M9 10h6M9 14h4" />
    </svg>
  )
}

export function RecoveryIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 12a8 8 0 1 1-2.35-5.65M20 4v6h-6" />
    </svg>
  )
}

export function PulseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 12h4l2-6 4 12 2-6h6" />
    </svg>
  )
}

export function SaveIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 3h12l2 2v16H5zM8 3v6h8V3M8 21v-7h8v7" />
    </svg>
  )
}

export function PlayIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}

export function SparkIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7zM19 17l.7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7z" />
    </svg>
  )
}
