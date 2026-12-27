import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import WelcomeLogin from '../components/WelcomeLogin'
import WelcomeSplash from '../components/WelcomeSplash'
import { byEquipment, DAILY_MOVES, EQUIPMENT, EXPERIENCE, GOALS, ROOM_EXTRAS, ROOM_SCALES, TRAINING_PLANS } from '../data/exercises'
import { BrandLogo, Icon } from '../lib/icons'
import { useApp } from '../context/AppContext'

const GENDERS = [
  { id: 'woman', title: 'Woman' },
  { id: 'man', title: 'Man' },
  { id: 'nonbinary', title: 'Non-binary' },
  { id: 'unspecified', title: 'Prefer not to say' },
]

function readSplashSeen() {
  try {
    return sessionStorage.getItem('forma-splash-seen') === '1'
  } catch {
    return false
  }
}

export default function Onboarding() {
  const { completeOnboarding } = useApp()
  const nav = useNavigate()
  const [phase, setPhase] = useState(() => (readSplashSeen() ? 'login' : 'splash'))
  const [step, setStep] = useState(0)
  const [stepDir, setStepDir] = useState(1)
  const [form, setForm] = useState({
    name: '',
    experience: 'beginner',
    days: 3,
    equipment: 'dumbbells',
    goal: 'hypertrophy',
    gender: '',
    heightCm: '',
    weightKg: '',
    age: '',
    planId: 'full-body',
    dailyMoves: ['goblet-squat', 'push-up', 'plank'],
    roomScale: 'spare',
    roomExtras: [],
    sessionHour: 7,
  })

  const bmi = (() => {
    const h = Number(form.heightCm)
    const w = Number(form.weightKg)
    if (!h || !w) return null
    return (w / (h / 100) ** 2).toFixed(1)
  })()

  const toggleMove = (id) => {
    const on = form.dailyMoves.includes(id)
    setForm({
      ...form,
      dailyMoves: on ? form.dailyMoves.filter((x) => x !== id) : [...form.dailyMoves, id],
    })
  }

  const toggleExtra = (id) => {
    const on = form.roomExtras.includes(id)
    setForm({
      ...form,
      roomExtras: on ? form.roomExtras.filter((x) => x !== id) : [...form.roomExtras, id],
    })
  }

  const roomLifts = byEquipment(form.equipment).length

  const handleSplashDone = useCallback(() => {
    try {
      sessionStorage.setItem('forma-splash-seen', '1')
    } catch {
      /* ignore */
    }
    setPhase('login')
  }, [])

  const handleLoginContinue = () => {
    setStepDir(1)
    setPhase('steps')
    setStep(0)
  }

  const goBack = () => {
    if (step > 0) {
      setStepDir(-1)
      setStep(step - 1)
      return
    }
    setPhase('login')
  }

  const next = () => {
    if (step < 4) {
      setStepDir(1)
      setStep(step + 1)
      return
    }
    const plan = TRAINING_PLANS.find((p) => p.id === form.planId)
    completeOnboarding({
      ...form,
      name: form.name.trim() || 'Athlete',
      days: plan?.days || 3,
      heightCm: Number(form.heightCm) || '',
      weightKg: Number(form.weightKg) || '',
      age: Number(form.age) || '',
    })
    nav('/')
  }

  const displayName = form.name.trim() || 'Athlete'

  return (
    <div className={`onboard onboard-phase-${phase}`}>
      <div className="onboard-bg" aria-hidden="true" />
      <div className="onboard-bg-orbs" aria-hidden="true" />

      {phase === 'splash' && <WelcomeSplash onDone={handleSplashDone} />}

      {phase === 'login' && (
        <WelcomeLogin
          name={form.name}
          onNameChange={(name) => setForm({ ...form, name })}
          onContinue={handleLoginContinue}
        />
      )}

      {phase === 'steps' && (
        <>
          <header className="onboard-header">
            <BrandLogo compact accent="#ae3455" />
            <p className="onboard-header-greet">
              Hey, <strong>{displayName}</strong>
            </p>
          </header>
          <section className="onboard-form">
            <div className="onboard-form-body">
              <div className="dots">
                {[0, 1, 2, 3, 4].map((i) => (
                  <i key={i} className={i <= step ? 'on' : ''} />
                ))}
              </div>
              <p className="kicker">Assessment {step + 1} of 5</p>

              <div key={step} className={`onboard-step-panel step-dir-${stepDir}`}>
              {step === 0 && (
                <>
                  <h2 className="display" style={{ marginBottom: 8 }}>
                    About you.
                  </h2>
                  <p className="sub" style={{ marginBottom: 18 }}>
                    Every plan, log, and form score is stamped to your profile.
                  </p>
                  <div className="onboard-field-block">
                    <p className="kicker">Gender</p>
                    <div className="ios-group">
                      {GENDERS.map((x) => (
                        <button
                          key={x.id}
                          type="button"
                          className={`choice option-pill ${form.gender === x.id ? 'on' : ''}`}
                          onClick={() => setForm({ ...form, gender: x.id })}
                        >
                          <b>{x.title}</b>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {step === 1 && (
                <>
                  <h2 className="display" style={{ marginBottom: 8 }}>
                    Training age.
                  </h2>
                  <p className="sub" style={{ marginBottom: 16 }}>
                    Honesty here keeps the first block from being too proud or too timid.
                  </p>
                  <div className="onboard-field-block">
                    <div className="ios-group">
                      {EXPERIENCE.map((x) => (
                        <button
                          key={x.id}
                          type="button"
                          className={`choice ${form.experience === x.id ? 'on' : ''}`}
                          onClick={() => setForm({ ...form, experience: x.id })}
                        >
                          <b>{x.title}</b>
                          <span>{x.copy}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <h2 className="display" style={{ marginBottom: 8 }}>
                    Your baseline.
                  </h2>
                  <p className="sub" style={{ marginBottom: 16 }}>
                    Height, weight, a plan you can keep, and the movements that already live in your week.
                  </p>

                  <div className="onboard-field-block">
                    <p className="kicker">Body data</p>
                    <div className="grid fields-3 onboard-metrics">
                      <div className="field">
                        <label>Height (cm)</label>
                        <input
                          type="number"
                          min="120"
                          max="230"
                          inputMode="decimal"
                          value={form.heightCm}
                          placeholder="170"
                          onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>Weight (kg)</label>
                        <input
                          type="number"
                          min="30"
                          max="250"
                          inputMode="decimal"
                          value={form.weightKg}
                          placeholder="65"
                          onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>Age (years)</label>
                        <input
                          type="number"
                          min="14"
                          max="90"
                          inputMode="numeric"
                          value={form.age}
                          placeholder="28"
                          onChange={(e) => setForm({ ...form, age: e.target.value })}
                        />
                      </div>
                    </div>
                    {bmi && <p className="tiny muted onboard-bmi">Body mass index {bmi}</p>}
                  </div>

                  <div className="onboard-field-block">
                    <p className="kicker">Training plan</p>
                    <div className="ios-group">
                      {TRAINING_PLANS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className={`choice plan-choice ${form.planId === p.id ? 'on' : ''}`}
                          onClick={() => setForm({ ...form, planId: p.id, days: p.days })}
                        >
                          <b>{p.title}</b>
                          <span>{p.copy}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="onboard-field-block">
                    <p className="kicker">Everyday movements</p>
                    <p className="tiny muted onboard-hint">
                      Tap the lifts you already use. They will be written into the first week.
                    </p>
                    <div className="chip-wrap onboard-chips">
                      {DAILY_MOVES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className={`chip ${form.dailyMoves.includes(m.id) ? 'on' : ''}`}
                          onClick={() => toggleMove(m.id)}
                        >
                          {m.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {step === 3 && (
                <div className="onboard-room-step">
                  <h2 className="display" style={{ marginBottom: 8 }}>
                    Your training space
                  </h2>
                  <p className="sub" style={{ marginBottom: 18 }}>
                    We only prescribe lifts that fit your setup.
                  </p>

                  <div className="onboard-field-block">
                    <p className="kicker">Setup</p>
                    <div className="ios-group">
                      {EQUIPMENT.map((x) => (
                        <button
                          key={x.id}
                          type="button"
                          className={`choice room-pick ${form.equipment === x.id ? 'on' : ''}`}
                          onClick={() => setForm({ ...form, equipment: x.id })}
                        >
                          <span className="room-pick-icon" aria-hidden="true">
                            <Icon name={x.icon} size={22} />
                          </span>
                          <span className="room-pick-body">
                            <b>{x.title}</b>
                            <span>{x.shortCopy}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="onboard-field-block">
                    <p className="kicker">Floor space</p>
                    <div className="ios-group">
                      {ROOM_SCALES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className={`choice room-pick ${form.roomScale === s.id ? 'on' : ''}`}
                          onClick={() => setForm({ ...form, roomScale: s.id })}
                        >
                          <span className="room-pick-icon" aria-hidden="true">
                            <Icon name={s.icon} size={22} />
                          </span>
                          <span className="room-pick-body">
                            <b>{s.title}</b>
                            <span>{s.shortCopy}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="onboard-field-block">
                    <p className="kicker">Also available</p>
                    <div className="room-extra-grid">
                      {ROOM_EXTRAS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`room-extra-tile ${form.roomExtras.includes(item.id) ? 'on' : ''}`}
                          onClick={() => toggleExtra(item.id)}
                        >
                          <span className="room-extra-icon" aria-hidden="true">
                            <Icon name={item.icon} size={22} />
                          </span>
                          <span className="room-extra-label">{item.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="room-summary">
                    <Icon name="target" size={16} />
                    <span>{roomLifts} movements ready for week 1</span>
                  </p>
                </div>
              )}
              {step === 4 && (
                <>
                  <h2 className="display" style={{ marginBottom: 8 }}>
                    What are we chasing?
                  </h2>
                  <p className="sub" style={{ marginBottom: 16 }}>
                    Sets, reps, and rest follow this — never the other way around.
                  </p>
                  <div className="onboard-field-block">
                    <div className="ios-group">
                      {GOALS.map((x) => (
                        <button
                          key={x.id}
                          type="button"
                          className={`choice ${form.goal === x.id ? 'on' : ''}`}
                          onClick={() => setForm({ ...form, goal: x.id })}
                        >
                          <b>{x.title}</b>
                          <span>{x.copy}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              </div>
            </div>

            <div className="onboard-form-footer row">
              <button className="btn btn-ghost" type="button" onClick={goBack}>
                Back
              </button>
              <button className="btn btn-primary" type="button" style={{ flex: 1 }} onClick={next}>
                {step === 4 ? 'Build my plan' : 'Continue'}
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
