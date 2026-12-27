import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../context/AppContext'
import { dayRangeCap, dayRangeLayout, generatePairCode, splitHeroNumber, todayActivity } from '../lib/activity'
import { bluetoothSupported, disconnectWatchHardware, requestWatchBluetooth, subscribeHeartRate } from '../lib/watch'
import { Icon } from '../lib/icons'
import { activityPresentation } from '../lib/demoData'

export default function TodayActivity() {
  const { state, connectWatch, disconnectWatch, setHeartRate } = useApp()
  const watch = state.watch || {}
  const { activity, demo, heartRateDemo, heartRate } = activityPresentation(todayActivity(state.logs, state.sessions), watch)
  const sampleLabel = 'Demo'
  const [focus, setFocus] = useState('kcal')
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState('bluetooth')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [foundName, setFoundName] = useState('FORMA Watch')
  const [pairCode, setPairCode] = useState('')
  const [typed, setTyped] = useState('')
  const [host, setHost] = useState(null)
  const inputRef = useRef(null)

  useEffect(() => {
    setHost(document.getElementById('forma-sheet-root'))
  }, [])

  useEffect(() => {
    if (!watch.connected) return undefined
    let live = false
    subscribeHeartRate((bpm) => {
      live = true
      setHeartRate(bpm)
    })
    const id = setInterval(() => {
      if (live) return
      const base = watch.heartRate || 68
      const next = Math.max(58, Math.min(118, base + Math.round((Math.random() - 0.48) * 4)))
      setHeartRate(next)
    }, 2200)
    return () => clearInterval(id)
  }, [watch.connected])

  useEffect(() => {
    if (open && step === 'code') inputRef.current?.focus()
  }, [open, step])

  const resetSheet = () => {
    setOpen(false)
    setStep('bluetooth')
    setBusy(false)
    setError('')
    setTyped('')
    setPairCode('')
  }

  const enableBluetooth = async () => {
    setBusy(true)
    setError('')
    try {
      const found = await requestWatchBluetooth()
      setFoundName(found.name)
      setPairCode(generatePairCode())
      setTyped('')
      setStep('code')
    } catch (err) {
      if (err?.name === 'NotFoundError' || err?.name === 'NotAllowedError') {
        setFoundName('FORMA Watch')
        setPairCode(generatePairCode())
        setTyped('')
        setStep('code')
      } else {
        setError(err?.message || 'Bluetooth was blocked. You can still pair with a code.')
        setFoundName('FORMA Watch')
        setPairCode(generatePairCode())
        setTyped('')
        setStep('code')
      }
    } finally {
      setBusy(false)
    }
  }

  const skipToCode = () => {
    setFoundName('FORMA Watch')
    setPairCode(generatePairCode())
    setTyped('')
    setError('')
    setStep('code')
  }

  const confirmCode = () => {
    if (typed.replace(/\s/g, '') !== pairCode) {
      setError('Code does not match the watch.')
      return
    }
    connectWatch({ name: foundName, code: pairCode, heartRate: 72 })
    resetSheet()
  }

  const dropWatch = async () => {
    await disconnectWatchHardware()
    disconnectWatch()
  }

  const hr = heartRate
  const metrics = {
    kcal: { label: 'Calories', value: activity.kcal },
    minutes: { label: 'Minutes', value: activity.minutes || 0 },
    workouts: { label: 'Workouts', value: activity.workouts },
  }
  const cycle = ['kcal', 'minutes', 'workouts']
  const active = metrics[focus] || metrics.kcal
  const hero = splitHeroNumber(active.value)
  const range = dayRangeLayout(active.value, dayRangeCap(focus, state.profile, active.value))
  const chips = [
    ...cycle.filter((id) => id !== focus).map((id) => ({ id, ...metrics[id] })),
    { id: 'hr', label: 'Heart rate', value: hr, demo: heartRateDemo },
  ]

  const cycleFocus = () => {
    const i = cycle.indexOf(focus)
    setFocus(cycle[(i + 1) % cycle.length])
  }

  return (
    <>
      <section className="home-activity">
        <div className="between home-activity-head">
          <div>
            <p className="home-activity-label">Today</p>
            <p className="home-activity-sub">{active.label} {demo && <span className="demo-badge">{sampleLabel}</span>}</p>
          </div>
          {watch.connected ? (
            <button
              className="watch-chip on"
              onClick={dropWatch}
              aria-label={`Disconnect ${watch.name || 'watch'}`}
              title={watch.name || 'Watch connected'}
            >
              Watch
            </button>
          ) : (
            <button className="watch-chip" onClick={() => setOpen(true)} aria-label="Connect watch">
              Watch
            </button>
          )}
        </div>

        <button
          className="home-activity-metric"
          type="button"
          onClick={cycleFocus}
          aria-label={`${demo ? `${sampleLabel}: ` : ''}${active.label} today. Tap to change metric.`}
        >
          <span>{hero.head}</span>
          <span className="accent">{hero.accent}</span>
          <span className="frac">{hero.frac}</span>
        </button>

        <div
          className="day-range"
          role="meter"
          aria-label={`${active.label} day range`}
          aria-valuemin={0}
          aria-valuemax={range.cap}
          aria-valuenow={Number(active.value) || 0}
        >
          <div className="day-range-scale">
            <span>0</span>
            <span>{range.cap.toLocaleString('en-US')}</span>
          </div>
          <div className="day-range-track">
            <i className="day-range-fill" style={{ left: `${range.start * 100}%`, width: `${range.width * 100}%` }} />
            <span
              className="day-range-pointer"
              style={{ left: `clamp(6px, ${range.pct * 100}%, calc(100% - 6px))` }}
            />
          </div>
        </div>

        {demo && <p className="demo-note">Sample activity. Connect a watch or log a workout to see your data.</p>}
        <div className="home-activity-chips">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className="home-activity-chip"
              onClick={chip.id === 'hr' ? () => (watch.connected ? dropWatch() : setOpen(true)) : () => setFocus(chip.id)}
            >
              <b>{chip.value}</b>
              <span>{chip.label} {chip.demo && <span className="demo-badge">{sampleLabel}</span>}</span>
            </button>
          ))}
        </div>
      </section>

      {open &&
        host &&
        createPortal(
          <div className="sheet-scrim" onClick={resetSheet}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              {step === 'bluetooth' ? (
                <>
                  <p className="kicker">Watch</p>
                  <h3 className="serif" style={{ fontSize: 26, margin: '6px 0 10px' }}>
                    Turn Bluetooth on.
                  </h3>
                  <p className="sub" style={{ marginBottom: 16 }}>
                    {bluetoothSupported()
                      ? 'FORMA will look for a nearby watch. After it appears, pair with the 6-digit code on the watch face.'
                      : 'This browser cannot open the system Bluetooth picker. You can still pair a FORMA Watch with a code.'}
                  </p>
                  {error && (
                    <p className="tiny" style={{ color: 'var(--coral)', marginBottom: 12 }}>
                      {error}
                    </p>
                  )}
                  <button className="btn btn-primary btn-block" onClick={enableBluetooth} disabled={busy}>
                    <Icon name="bluetooth" size={16} /> {busy ? 'Scanning…' : 'Enable Bluetooth'}
                  </button>
                  <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={skipToCode}>
                    Pair with code only
                  </button>
                </>
              ) : (
                <>
                  <p className="kicker">{foundName} found</p>
                  <h3 className="serif" style={{ fontSize: 26, margin: '6px 0 10px' }}>
                    Enter pairing code.
                  </h3>
                  <div className="watch-face" aria-hidden="true">
                    <span>FORMA</span>
                    <strong>
                      {pairCode.slice(0, 3)} {pairCode.slice(3)}
                    </strong>
                  </div>
                  <p className="tiny" style={{ margin: '10px 0 12px' }}>
                    Type the 6-digit code shown on the watch.
                  </p>
                  <input
                    ref={inputRef}
                    className="code-input"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="000000"
                    value={typed}
                    onChange={(e) => {
                      setTyped(e.target.value.replace(/\D/g, '').slice(0, 6))
                      setError('')
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && confirmCode()}
                  />
                  {error && (
                    <p className="tiny" style={{ color: 'var(--coral)', marginTop: 8 }}>
                      {error}
                    </p>
                  )}
                  <button
                    className="btn btn-primary btn-block"
                    style={{ marginTop: 14 }}
                    onClick={confirmCode}
                    disabled={typed.length !== 6}
                  >
                    Pair watch
                  </button>
                  <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={resetSheet}>
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>,
          document.getElementById('forma-sheet-root') || host
        )}
    </>
  )
}
