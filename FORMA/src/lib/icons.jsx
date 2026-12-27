const strokeProps = (stroke = 1.7) => ({
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: stroke,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
})

function Svg({ size = 22, children, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}>
      {children}
    </svg>
  )
}

const paths = {
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" {...strokeProps()} />
    </>
  ),
  scan: (
    <>
      <path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3" {...strokeProps()} />
      <circle cx="12" cy="12" r="3.2" {...strokeProps()} />
    </>
  ),
  dumbbell: (
    <>
      <path d="M6 9v6M18 9v6M8.5 10.5v3h7v-3zM4 10.5v3M20 10.5v3" {...strokeProps(1.8)} />
    </>
  ),
  chart: (
    <>
      <path d="M4 19h16M7 16v-5M12 16V8M17 16v-8" {...strokeProps()} />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="9" r="3" {...strokeProps()} />
      <path d="M4 19c.5-3 2.6-4.5 5-4.5S13.5 16 14 19" {...strokeProps()} />
      <circle cx="16.5" cy="9.5" r="2.2" {...strokeProps()} />
      <path d="M16 14.6c2.2.3 3.8 1.7 4.2 4.4" {...strokeProps()} />
    </>
  ),
  spark: (
    <>
      <path d="M12 3.5 13.8 9H19l-4.2 3.2L16.4 18 12 14.8 7.6 18l1.6-5.8L5 9h5.2z" {...strokeProps()} />
    </>
  ),
  camera: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" {...strokeProps()} />
      <circle cx="12" cy="13.5" r="3.2" {...strokeProps()} />
      <path d="M9 7 10.2 4.8h3.6L15 7" {...strokeProps()} />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" {...strokeProps()} />
      <circle cx="9" cy="9.5" r="1.4" {...strokeProps()} />
      <path d="M4 16.5 9 12l4 3.2 2.2-1.8 4.8 3.1" {...strokeProps()} />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6.5" width="12.5" height="11" rx="2" {...strokeProps()} />
      <path d="M15.5 10.2 21 7.5v9l-5.5-2.7z" {...strokeProps()} />
    </>
  ),
  play: <path d="M8 6.5v11l10-5.5z" {...strokeProps()} />,
  pause: (
    <>
      <path d="M8 6.5v11M16 6.5v11" {...strokeProps(2)} />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8" {...strokeProps()} />
      <path d="M12 8v4.4l3 1.8" {...strokeProps()} />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 19 6.5v6.2c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.5z" {...strokeProps()} />
      <path d="M9 12.2 11.1 14.4 15.2 9.8" {...strokeProps()} />
    </>
  ),
  flame: (
    <path d="M12 20c3.4 0 5.5-2.3 5.5-5.4 0-3.3-2.2-5.2-3.6-6.8-.4 2.2-1.6 3.3-1.9 3.3S10.4 9 10.8 6.2C8.4 7.8 6.5 10.3 6.5 14c0 3.2 2.1 6 5.5 6z" {...strokeProps()} />
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="7.5" {...strokeProps()} />
      <circle cx="12" cy="12" r="3.2" {...strokeProps()} />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4" {...strokeProps()} />
    </>
  ),
  zap: <path d="M13 3 6.5 13h5L11 21l6.5-10h-5z" {...strokeProps()} />,
  chevron: <path d="M9 5.5 15.5 12 9 18.5" {...strokeProps()} />,
  back: <path d="M15 5.5 8.5 12 15 18.5" {...strokeProps()} />,
  plus: <path d="M12 6v12M6 12h12" {...strokeProps()} />,
  check: <path d="M5.5 12.5 10 17l8.5-9" {...strokeProps()} />,
  live: (
    <>
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <circle cx="12" cy="12" r="6" {...strokeProps()} />
      <circle cx="12" cy="12" r="9" {...strokeProps(1.2)} />
    </>
  ),
  book: (
    <>
      <path d="M5 5.5h11.5A2.5 2.5 0 0 1 19 8v11.5H7.5A2.5 2.5 0 0 0 5 22z" {...strokeProps()} />
      <path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19" {...strokeProps()} />
    </>
  ),
  body: (
    <>
      <circle cx="12" cy="5" r="2.1" {...strokeProps()} />
      <path d="M8 10.5h8L18 21M6 21l2-10.5M12 10.5V15" {...strokeProps()} />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.4" {...strokeProps()} />
      <path d="M12 3.2v1.8M12 19v1.8M4.6 4.6l1.3 1.3M18.1 18.1l1.3 1.3M3.2 12h1.8M19 12h1.8M4.6 19.4l1.3-1.3M18.1 5.9l1.3-1.3" {...strokeProps()} />
    </>
  ),
  moon: (
    <path d="M15.2 4.2A7.6 7.6 0 1 0 19.8 14 6.2 6.2 0 0 1 15.2 4.2z" {...strokeProps()} />
  ),
  rest: (
    <>
      <path d="M5 16h14M7.5 16V9.5A4.5 4.5 0 0 1 12 5a4.5 4.5 0 0 1 4.5 4.5V16" {...strokeProps()} />
      <path d="M9 19h6" {...strokeProps()} />
    </>
  ),
  heart: (
    <path d="M12 19.2 6.2 13.7A3.8 3.8 0 1 1 12 8.4a3.8 3.8 0 1 1 5.8 5.3z" {...strokeProps()} />
  ),
  watch: (
    <>
      <rect x="7.2" y="6.5" width="9.6" height="11" rx="2.2" {...strokeProps()} />
      <path d="M9.2 6.5V4.6h5.6V6.5M9.2 17.5v1.9h5.6v-1.9M12 10.2v2.2l1.6 1" {...strokeProps()} />
    </>
  ),
  bluetooth: (
    <path d="M7.5 7.8 16.5 16l-4.5 3.8V4.2L16.5 8 7.5 16.2" {...strokeProps()} />
  ),
  'arrow-ne': (
    <path d="M7 17 17 7M10 7h7v7" {...strokeProps(2)} />
  ),
  send: (
    <path d="M4.2 12 20 5.2 13.4 20l-1.8-6.4zM11.6 13.6 20 5.2" {...strokeProps(1.8)} />
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.1" {...strokeProps(1.8)} />
      <path d="M12 3.4v2.2M12 18.4v2.2M3.4 12h2.2M18.4 12h2.2M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6" {...strokeProps(1.8)} />
    </>
  ),
  squat: (
    <>
      <circle cx="12" cy="5.4" r="2.1" {...strokeProps(1.8)} />
      <path d="M7 10.2 12 19.2 17 10.2" {...strokeProps(1.8)} />
    </>
  ),
  hinge: (
    <>
      <circle cx="16.2" cy="5.4" r="2.1" {...strokeProps(1.8)} />
      <path d="M14.8 7.6 8 14.4V20.4M8 14.4h9.2" {...strokeProps(1.8)} />
    </>
  ),
  lunge: (
    <>
      <circle cx="10.2" cy="5.4" r="2.1" {...strokeProps(1.8)} />
      <path d="M10.2 7.8v5.4L16.8 20.4M10.2 13.4 5.4 20.4" {...strokeProps(1.8)} />
    </>
  ),
  press: (
    <>
      <path d="M12 3.8v8.4M8.4 8.2 12 3.8l3.6 4.4" {...strokeProps(1.8)} />
      <path d="M7 20.4 12 13.6 17 20.4" {...strokeProps(1.8)} />
    </>
  ),
  pull: (
    <>
      <path d="M5 6.4h14" {...strokeProps(1.8)} />
      <path d="M12 6.4v6.2M8 20.4 12 12.6 16 20.4" {...strokeProps(1.8)} />
    </>
  ),
  core: (
    <>
      <circle cx="12" cy="5.2" r="2" {...strokeProps(1.8)} />
      <rect x="8.1" y="8.6" width="7.8" height="6.2" rx="1.5" {...strokeProps(1.8)} />
      <path d="M9.4 15 8 20.4M14.6 15 16 20.4" {...strokeProps(1.8)} />
    </>
  ),
  gait: (
    <>
      <circle cx="12.2" cy="5.2" r="2" {...strokeProps(1.8)} />
      <path d="M12.2 7.5 9.6 13.2 6.6 20.4M12.2 13.2 16.6 20.4M12.2 9.6 16.4 12" {...strokeProps(1.8)} />
    </>
  ),
  gym: (
    <>
      <path d="M4 9.5h16M4 14.5h16" {...strokeProps(1.8)} />
      <path d="M7 7v10M17 7v10M10 9v6M14 9v6" {...strokeProps(1.8)} />
    </>
  ),
  'space-tight': (
    <>
      <rect x="7" y="7" width="10" height="10" rx="1.5" {...strokeProps(1.8)} />
      <path d="M9.5 10.5h5M9.5 13.5h5" {...strokeProps(1.8)} />
    </>
  ),
  'space-open': (
    <>
      <path d="M8 16V8h8v8z" {...strokeProps(1.8)} />
      <path d="M5 12H3M21 12h-2M12 5V3M12 21v-2" {...strokeProps(1.8)} />
    </>
  ),
  mat: (
    <>
      <rect x="5" y="9" width="14" height="8" rx="2" {...strokeProps(1.8)} />
      <path d="M8 12h8M8 14.5h5" {...strokeProps(1.8)} />
    </>
  ),
  band: (
    <>
      <path d="M7 8.5c2.5-2 5.5-2 8 0s5.5 2 8 0" {...strokeProps(1.8)} />
      <path d="M7 15.5c2.5 2 5.5 2 8 0s5.5-2 8 0" {...strokeProps(1.8)} />
    </>
  ),
  bench: (
    <>
      <path d="M5 14h14M7 14V9.5h10V14" {...strokeProps(1.8)} />
      <path d="M8.5 14v3M15.5 14v3" {...strokeProps(1.8)} />
    </>
  ),
  pullbar: (
    <>
      <path d="M5 8.5h14M8.5 8.5V6M15.5 8.5V6" {...strokeProps(1.8)} />
      <path d="M12 8.5v11" {...strokeProps(1.8)} />
    </>
  ),
  kettlebell: (
    <>
      <path d="M10.5 6.5a3.5 3.5 0 0 1 3 0" {...strokeProps(1.8)} />
      <path d="M12 10v2.5" {...strokeProps(1.8)} />
      <path d="M8.5 12.5h7l-.8 6.5H9.3z" {...strokeProps(1.8)} />
    </>
  ),
  cable: (
    <>
      <path d="M8 5.5v13M16 5.5v13" {...strokeProps(1.8)} />
      <circle cx="8" cy="10" r="2.2" {...strokeProps(1.8)} />
      <path d="M16 14.5H12.5L11 17.5h5l-1.5-3z" {...strokeProps(1.8)} />
    </>
  ),
}

export function Icon({ name, size = 22, className }) {
  return (
    <Svg size={size} className={className}>
      {paths[name] || paths.target}
    </Svg>
  )
}

export function patternIcon(pattern = '') {
  if (pattern.includes('Squat')) return 'squat'
  if (pattern.includes('Lunge')) return 'lunge'
  if (pattern.includes('Hinge') || pattern === 'Bridge') return 'hinge'
  if (pattern.includes('Press')) return 'press'
  if (pattern.includes('Pull') || pattern.includes('Rotation')) return 'pull'
  if (pattern === 'Gait') return 'gait'
  return 'core'
}

const MUSCLE_ICONS = {
  All: 'target',
  Quadriceps: 'squat',
  'Gluteus Maximus': 'hinge',
  Hamstrings: 'hinge',
  'Pectoralis Major': 'press',
  'Latissimus Dorsi': 'pull',
  'Anterior Deltoid': 'press',
  'Lateral Deltoid': 'press',
  'Rear Deltoid': 'pull',
  'Biceps Brachii': 'pull',
  Triceps: 'press',
  Core: 'core',
  'Erector Spinae': 'hinge',
}

export function muscleIcon(name = '') {
  return MUSCLE_ICONS[name] || 'body'
}

const LOGO_GREEN = '#ae3455'

export function BrandMark({ size = 28, color = LOGO_GREEN }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        fill={color}
        d="M8.8 5.6c.15-.9.85-1.4 1.75-1.4h4.7c1 0 1.55.65 1.4 1.5L8.2 43.4c-.15.9-.85 1.4-1.75 1.4H1.8c-1 0-1.55-.65-1.4-1.5L8.8 5.6Z"
      />
      <path
        fill={color}
        d="M17.6 19.2c.15-.85.8-1.35 1.7-1.35h4.2c.95 0 1.45.6 1.3 1.4L19.6 43.4c-.15.85-.8 1.35-1.7 1.35h-4.2c-.95 0-1.45-.6-1.3-1.4L17.6 19.2Z"
      />
      <path
        fill={color}
        d="M19.2 4.2h23.2c1.45 0 2.05 1 1.6 2.35L41 15.6c-.4 1.15-1.4 1.5-2.7 1.5H18.2c-1.25 0-1.7-1-1.3-2.15L18.4 5.5c.25-.85.5-1.3.8-1.3Z"
      />
      <path
        fill={color}
        d="M21.4 21.6h14.4c1.25 0 1.8.9 1.45 2l-1.7 4.55c-.35 1-1.25 1.3-2.35 1.3H18.6c-1.15 0-1.55-.9-1.2-1.9l1.5-4.3c.3-.85.6-1.65 2.5-1.65Z"
      />
    </svg>
  )
}

export function BrandLogo({ compact = false, accent }) {
  return (
    <div className={`brand-logo ${compact ? 'is-compact' : 'is-stack'}`} aria-label="FORMA Form Lab">
      <BrandMark size={compact ? 26 : 44} color={accent ?? LOGO_GREEN} />
      <div className="brand-logo-type">
        <span className="brand-logo-name">FORMA</span>
        <span className="brand-logo-sub">FORM LAB</span>
      </div>
    </div>
  )
}
