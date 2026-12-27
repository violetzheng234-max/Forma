import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { LANGS, t } from '../lib/i18n'
import { TRAINING_PLANS } from '../data/exercises'
import { AGE_BANDS, ageFromBand, bandFromAge } from '../lib/plans'

function Toggle({ on, onClick, label }) {
  return (
    <button type="button" className={`set-toggle ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on} aria-label={label}>
      <i />
    </button>
  )
}

function makeId() {
  return `F-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`
}

export default function Settings() {
  const { state, rebuildPlan, updateSettings, patchProfile, setTheme, retake, disconnectWatch, reset } = useApp()
  const lang = state.settings?.language || 'en'
  const tr = (key) => t(lang, key)
  const p = state.profile || {}
  const s = state.settings || {}
  const [form, setForm] = useState({
    name: p.name || '',
    athleteId: p.athleteId || '',
    age: p.age || '',
    ageBand: p.ageBand || bandFromAge(p.age) || '',
    gender: p.gender || '',
    heightCm: p.heightCm || '',
    weightKg: p.weightKg || '',
    goal: p.goal || 'habit',
    experience: p.experience || 'beginner',
    planId: p.planId || 'full-body',
    equipment: p.equipment || 'dumbbells',
    sessionHour: p.sessionHour || 7,
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (p.athleteId) return
    const athleteId = makeId()
    setForm((f) => ({ ...f, athleteId }))
    patchProfile({ athleteId })
  }, [p.athleteId])

  const patch = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const saveProfile = () => {
    const plan = TRAINING_PLANS.find((x) => x.id === form.planId)
    rebuildPlan({
      ...p,
      ...form,
      name: form.name.trim() || 'Athlete',
      athleteId: form.athleteId.trim() || makeId(),
      ageBand: form.ageBand || bandFromAge(form.age) || '',
      age: Number(form.age) || ageFromBand(form.ageBand) || '',
      heightCm: Number(form.heightCm) || '',
      weightKg: Number(form.weightKg) || '',
      sessionHour: Number(form.sessionHour) || 7,
      days: plan?.days || p.days || 3,
    })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2200)
  }

  return (
    <div className="page settings-page">
      <header className="page-head">
        <div>
          <p className="kicker">{tr('set_kicker')}</p>
          <h2 className="display">{tr('set_title')}</h2>
          <Link to="/" className="tiny" style={{ fontWeight: 700, display: 'inline-block', marginTop: 8 }}>
            ← {tr('tab_home')}
          </Link>
        </div>
      </header>

      <section className="card">
        <p className="kicker">{tr('set_profile')}</p>
        <div className="field" style={{ marginTop: 12 }}>
          <label>{tr('set_name')}</label>
          <input value={form.name} onChange={(e) => patch('name', e.target.value)} />
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label>{tr('set_id')}</label>
          <input value={form.athleteId} onChange={(e) => patch('athleteId', e.target.value)} />
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label>{tr('set_gender')}</label>
          <select value={form.gender} onChange={(e) => patch('gender', e.target.value)}>
            <option value="">{tr('gender_unspecified')}</option>
            <option value="woman">{tr('gender_woman')}</option>
            <option value="man">{tr('gender_man')}</option>
            <option value="nonbinary">{tr('gender_nonbinary')}</option>
            <option value="unspecified">{tr('gender_unspecified')}</option>
          </select>
        </div>
      </section>

      <section className="card" style={{ marginTop: 12 }}>
        <p className="kicker">{tr('set_body')}</p>
        <p className="tiny muted" style={{ margin: '8px 0 12px' }}>{tr('set_body_copy')}</p>
        <div className="field" style={{ marginBottom: 8 }}>
          <label>{tr('set_age_band')}</label>
        </div>
        <p className="tiny muted" style={{ margin: '0 0 10px' }}>{tr('set_age_copy')}</p>
        <div className="set-langs">
          {AGE_BANDS.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`chip ${form.ageBand === b.id ? 'on' : ''}`}
              onClick={() => {
                const next = { ...form, ageBand: b.id, age: b.age }
                setForm(next)
                const plan = TRAINING_PLANS.find((x) => x.id === next.planId)
                rebuildPlan({
                  ...p,
                  ...next,
                  name: next.name.trim() || 'Athlete',
                  athleteId: next.athleteId.trim() || p.athleteId,
                  ageBand: b.id,
                  age: b.age,
                  heightCm: Number(next.heightCm) || '',
                  weightKg: Number(next.weightKg) || '',
                  sessionHour: Number(next.sessionHour) || 7,
                  days: plan?.days || p.days || 3,
                })
              }}
            >
              {tr(`age_${b.id}`)}
            </button>
          ))}
        </div>
        {form.ageBand ? (
          <p className="tiny muted" style={{ margin: '10px 0 12px' }}>{tr(`age_${form.ageBand}_hint`)}</p>
        ) : null}
        <div className="grid stats-2">
          <div className="field">
            <label>{tr('set_height')}</label>
            <input type="number" value={form.heightCm} onChange={(e) => patch('heightCm', e.target.value)} />
          </div>
          <div className="field">
            <label>{tr('set_weight')}</label>
            <input type="number" value={form.weightKg} onChange={(e) => patch('weightKg', e.target.value)} />
          </div>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label>{tr('set_goal')}</label>
          <select value={form.goal} onChange={(e) => patch('goal', e.target.value)}>
            <option value="hypertrophy">{tr('goal_hypertrophy')}</option>
            <option value="strength">{tr('goal_strength')}</option>
            <option value="conditioning">{tr('goal_conditioning')}</option>
            <option value="habit">{tr('goal_habit')}</option>
          </select>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label>{tr('set_exp')}</label>
          <select value={form.experience} onChange={(e) => patch('experience', e.target.value)}>
            <option value="beginner">{tr('exp_beginner')}</option>
            <option value="intermediate">{tr('exp_intermediate')}</option>
            <option value="advanced">{tr('exp_advanced')}</option>
          </select>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label>{tr('set_plan')}</label>
          <select value={form.planId} onChange={(e) => patch('planId', e.target.value)}>
            <option value="full-body">{tr('plan_full_body')}</option>
            <option value="upper-lower">{tr('plan_upper_lower')}</option>
            <option value="push-pull-legs">{tr('plan_ppl')}</option>
          </select>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label>{tr('set_equip')}</label>
          <select value={form.equipment} onChange={(e) => patch('equipment', e.target.value)}>
            <option value="bodyweight">{tr('eq_bodyweight')}</option>
            <option value="dumbbells">{tr('eq_dumbbells')}</option>
            <option value="full-gym">{tr('eq_full')}</option>
          </select>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label>{tr('set_hour')}</label>
          <input type="number" min="5" max="22" value={form.sessionHour} onChange={(e) => patch('sessionHour', e.target.value)} />
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} type="button" onClick={saveProfile}>
          {saved ? tr('set_saved') : tr('set_save')}
        </button>
      </section>

      <section className="card" style={{ marginTop: 12 }}>
        <p className="kicker">{tr('set_language')}</p>
        <p className="tiny muted" style={{ margin: '8px 0 12px' }}>{tr('set_language_copy')}</p>
        <div className="set-langs">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`chip ${lang === l.id ? 'on' : ''}`}
              onClick={() => updateSettings({ language: l.id })}
            >
              {lang === 'en' ? l.english : l.native}
            </button>
          ))}
        </div>
      </section>

      <section className="card" style={{ marginTop: 12 }}>
        <p className="kicker">{tr('set_display')}</p>
        <div className="set-row">
          <div>
            <b>{tr('set_senior')}</b>
            <p className="tiny muted">{tr('set_senior_copy')}</p>
          </div>
          <Toggle on={!!s.senior} label={tr('set_senior')} onClick={() => updateSettings({ senior: !s.senior })} />
        </div>
        <div className="set-row">
          <div>
            <b>{tr('set_eyes')}</b>
            <p className="tiny muted">{tr('set_eyes_copy')}</p>
          </div>
          <Toggle on={!!s.eyeCare} label={tr('set_eyes')} onClick={() => updateSettings({ eyeCare: !s.eyeCare })} />
        </div>
        <p className="tiny muted" style={{ margin: '8px 0 8px' }}>{tr('set_theme')}</p>
        <div className="set-langs">
          <button type="button" className={`chip ${state.theme !== 'night' ? 'on' : ''}`} onClick={() => setTheme('day')}>
            {tr('set_day')}
          </button>
          <button type="button" className={`chip ${state.theme === 'night' ? 'on' : ''}`} onClick={() => setTheme('night')}>
            {tr('set_night')}
          </button>
        </div>
      </section>

      <section className="card" style={{ marginTop: 12 }}>
        <p className="kicker">{tr('set_training')}</p>
        <p className="tiny muted" style={{ margin: '8px 0 8px' }}>{tr('set_units')}</p>
        <div className="set-langs">
          <button type="button" className={`chip ${s.units !== 'lb' ? 'on' : ''}`} onClick={() => updateSettings({ units: 'kg' })}>
            {tr('set_kg')}
          </button>
          <button type="button" className={`chip ${s.units === 'lb' ? 'on' : ''}`} onClick={() => updateSettings({ units: 'lb' })}>
            {tr('set_lb')}
          </button>
        </div>
        <div className="set-row">
          <div>
            <b>{tr('set_beep')}</b>
            <p className="tiny muted">{tr('set_beep_copy')}</p>
          </div>
          <Toggle on={s.restBeep !== false} label={tr('set_beep')} onClick={() => updateSettings({ restBeep: s.restBeep === false })} />
        </div>
        <div className="set-row">
          <div>
            <b>{tr('set_haptic')}</b>
          </div>
          <Toggle on={s.haptics !== false} label={tr('set_haptic')} onClick={() => updateSettings({ haptics: s.haptics === false })} />
        </div>
        <div className="set-row">
          <div>
            <b>{tr('set_remind')}</b>
            <p className="tiny muted">{tr('set_remind_copy')}</p>
          </div>
          <Toggle on={!!s.reminders} label={tr('set_remind')} onClick={() => updateSettings({ reminders: !s.reminders })} />
        </div>
      </section>

      <section className="card" style={{ marginTop: 12 }}>
        <p className="kicker">{tr('set_assess')}</p>
        <p className="tiny muted" style={{ margin: '8px 0 12px' }}>{tr('set_retake_copy')}</p>
        <button className="btn btn-primary btn-block" type="button" onClick={retake}>
          {tr('set_retake')}
        </button>
      </section>

      <section className="card" style={{ marginTop: 12, marginBottom: 8 }}>
        <p className="kicker">{tr('set_data')}</p>
        <div className="set-row">
          <div>
            <b>{tr('set_watch')}</b>
            <p className="tiny muted">{state.watch?.connected ? `${tr('set_watch_on')} · ${state.watch.name}` : tr('set_watch_off')}</p>
          </div>
        </div>
        {state.watch?.connected && (
          <button className="btn btn-ghost btn-block" type="button" onClick={disconnectWatch}>
            {tr('set_disconnect')}
          </button>
        )}
        <p className="tiny muted" style={{ margin: '12px 0 10px' }}>{tr('set_reset_copy')}</p>
        <button className="btn btn-ghost btn-block" type="button" onClick={reset}>
          {tr('set_reset')}
        </button>
      </section>
    </div>
  )
}
