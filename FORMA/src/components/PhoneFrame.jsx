import { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'

const FRAME_W = 458
const FRAME_H = 960

function nowLabel() {
  const d = new Date()
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export default function PhoneFrame({ children }) {
  const { state } = useApp()
  const theme = 'day'
  const onDark = false
  const [time, setTime] = useState(nowLabel)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const tick = setInterval(() => setTime(nowLabel()), 1000)
    const fit = () => {
      const s = Math.min((window.innerWidth - 28) / FRAME_W, (window.innerHeight - 28) / FRAME_H, 1)
      setScale(Math.max(0.42, s))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => {
      clearInterval(tick)
      window.removeEventListener('resize', fit)
    }
  }, [])

  return (
    <div className="studio" style={{ position: 'relative' }}>
      <div className="phone-fit" style={{ width: FRAME_W * scale, height: FRAME_H * scale }}>
        <div className="iphone" style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          <span className="hw-btn action" />
          <span className="hw-btn vol-up" />
          <span className="hw-btn vol-down" />
          <span className="hw-btn power" />
          <div className="iphone-glass">
            <div
              className="iphone-screen"
              data-theme={theme}
              data-senior={state.settings?.senior ? 'on' : 'off'}
              data-eyes={state.settings?.eyeCare ? 'on' : 'off'}
              lang={state.settings?.language === 'en' ? 'en-US' : state.settings?.language || 'en-US'}
            >
              <header className={`ios-status ${onDark ? 'on-dark' : ''}`}>
                <span className="ios-time">{time}</span>
                <div className="dynamic-island" aria-hidden="true">
                  <i className="island-cam" />
                  <i className="island-dot" />
                </div>
                <div className="ios-sys" aria-hidden="true">
                  <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor">
                    <rect x="0" y="8" width="2.4" height="4" rx="0.4" />
                    <rect x="3.6" y="5.5" width="2.4" height="6.5" rx="0.4" />
                    <rect x="7.2" y="3" width="2.4" height="9" rx="0.4" />
                    <rect x="10.8" y="0.5" width="2.4" height="11.5" rx="0.4" opacity="0.28" />
                  </svg>
                  <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <path d="M1.2 8.2a7.2 7.2 0 0 1 13.6 0" />
                    <path d="M4 9.6a4.2 4.2 0 0 1 8 0" />
                    <circle cx="8" cy="10.8" r="0.9" fill="currentColor" stroke="none" />
                  </svg>
                  <span className="ios-battery">
                    <span style={{ width: '72%' }} />
                  </span>
                </div>
              </header>
              <div className="ios-app">{children}</div>
              <div className="home-indicator" />
              <div id="forma-sheet-root" className="sheet-root" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
