import { BrandLogo } from '../lib/icons'

const ACCENT = '#ae3455'
const HERO_IMAGE = '/home-hero.png?v=1'

function CoachIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M16 3.5 18.4 11h7.8l-6.3 4.6 2.4 7.4L16 18.8 9.7 23l2.4-7.4L5.8 11h7.8L16 3.5Z"
        fill={ACCENT}
      />
      <path
        d="M8.5 24.5c1.2-2.2 3.4-3.5 7.5-3.5s6.3 1.3 7.5 3.5"
        stroke={ACCENT}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M12 27.5h8" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    </svg>
  )
}

function LabIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M7 8h18v16H7V8Z" stroke={ACCENT} strokeWidth="2" strokeLinejoin="round" />
      <path d="M7 12h18M11 8V6M21 8V6" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
      <circle cx="13" cy="17" r="2.2" fill={ACCENT} />
      <circle cx="20" cy="15.5" r="1.6" fill={ACCENT} opacity="0.75" />
      <path
        d="M13 19.2v3.3M17.5 18.2v4.3M22 17v5.5"
        stroke={ACCENT}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M4 11.5 7 8M28 11.5 25 8M4 20.5 7 24M28 20.5 25 24" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function ProgressIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M6 25V12M13 25V8M20 25V15M27 25V5" stroke={ACCENT} strokeWidth="3" strokeLinecap="round" />
      <path
        d="M6 18.5 13 11.5 20 16.5 27 9"
        stroke={ACCENT}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.55"
      />
      <circle cx="27" cy="9" r="2.5" fill={ACCENT} />
    </svg>
  )
}

const FEATURES = [
  { Icon: CoachIcon, label: 'AI Coach', desc: 'Real-time cues' },
  { Icon: LabIcon, label: 'Form Lab', desc: 'Pose analysis' },
  { Icon: ProgressIcon, label: 'Progress', desc: 'Track every rep' },
]

export default function WelcomeLogin({ name, onNameChange, onContinue }) {
  const trimmed = name.trim()
  const canContinue = trimmed.length > 0

  return (
    <section className="welcome-login">
      <div className="welcome-login-hero">
        <img className="welcome-login-photo" src={HERO_IMAGE} alt="" />
        <div className="welcome-login-hero-fade" aria-hidden="true" />
        <div className="welcome-login-hero-logo">
          <BrandLogo compact accent={ACCENT} />
        </div>
      </div>

      <div className="welcome-login-panel">
        <div className="welcome-login-card">
          <div className="welcome-login-copy">
            <p className="welcome-login-kicker">Form Lab</p>
            <h2 className="welcome-login-title">Better form. Better you.</h2>
            <p className="welcome-login-sub">
              A little guidance. A stronger practice. Training that grows with you.
            </p>
          </div>
          <label className="welcome-login-label" htmlFor="welcome-name">
            What should we call you?
          </label>
          <input
            id="welcome-name"
            className="welcome-login-input"
            value={name}
            placeholder="Alex"
            autoComplete="name"
            onChange={(e) => onNameChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canContinue) onContinue()
            }}
          />
          <button
            type="button"
            className={`btn btn-primary btn-block welcome-login-cta ${canContinue ? 'is-ready' : ''}`}
            disabled={!canContinue}
            onClick={onContinue}
          >
            Get started
          </button>
        </div>

        <ul className="welcome-login-features">
          {FEATURES.map(({ Icon, label, desc }) => (
            <li key={label}>
              <span className="welcome-login-feature-icon" aria-hidden="true">
                <Icon />
              </span>
              <b>{label}</b>
              <span>{desc}</span>
            </li>
          ))}
        </ul>

        <p className="welcome-login-foot">
          Your data stays on this device. No account required.
        </p>
      </div>
    </section>
  )
}
