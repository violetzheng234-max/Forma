import { useEffect, useState } from 'react'
import { BrandMark } from '../lib/icons'

const ACCENT = '#ae3455'

export default function WelcomeSplash({ onDone }) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const leaveTimer = setTimeout(() => setLeaving(true), 2200)
    const doneTimer = setTimeout(onDone, 2800)
    return () => {
      clearTimeout(leaveTimer)
      clearTimeout(doneTimer)
    }
  }, [onDone])

  return (
    <section className={`welcome-splash ${leaving ? 'is-leaving' : ''}`} aria-label="Loading">
      <div className="welcome-splash-glow" aria-hidden="true" />
      <div className="welcome-splash-ring" aria-hidden="true">
        <span />
      </div>
      <div className="welcome-splash-logo">
        <BrandMark size={56} color={ACCENT} />
      </div>
      <div className="welcome-splash-type">
        <h1>FORMA</h1>
        <p>Form Lab</p>
      </div>
      <p className="welcome-splash-status">Initializing your form lab…</p>
      <div className="welcome-splash-bar" aria-hidden="true">
        <i />
      </div>
    </section>
  )
}
