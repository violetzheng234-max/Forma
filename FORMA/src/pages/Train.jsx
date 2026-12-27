import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatWork, todaySession } from '../lib/plans'
import { EXERCISE_MAP } from '../data/exercises'
import { formatClock } from '../components/Draw'
import { Icon, patternIcon } from '../lib/icons'
import { suggestOverload } from '../lib/overload'
import { fromDisplayLoad, loadUnit } from '../lib/units'

function Stepper({ label, value, onChange, step = 1, min = 0, max }) {
  const bump = (dir) => {
    const next = +(Number(value) + dir * step).toFixed(1)
    const clipped = Math.max(min, max == null ? next : Math.min(max, next))
    onChange(clipped)
  }
  return (
    <div className="train-step">
      <span>{label}</span>
      <div className="train-step-row">
        <button type="button" onClick={() => bump(-1)} aria-label={`Decrease ${label}`}>
          −
        </button>
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <button type="button" onClick={() => bump(1)} aria-label={`Increase ${label}`}>
          +
        </button>
      </div>
    </div>
  )
}

export default function Train() {
  const { state, addLog, addSession } = useApp()
  const units = state.settings?.units === 'lb' ? 'lb' : 'kg'
  const useLb = units === 'lb'
  const planned = todaySession(state.plan) || state.plan?.sessions?.[0]
  const [started, setStarted] = useState(false)
  const [idx, setIdx] = useState(0)
  const [setNo, setSetNo] = useState(1)
  const [phase, setPhase] = useState('work')
  const [left, setLeft] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [draft, setDraft] = useState({ weight: 20, reps: 8, rpe: 7 })
  const block = planned?.exercises?.[idx]
  const exercise = EXERCISE_MAP[block?.exerciseId]
  const overload = block ? suggestOverload(state.logs, block.exerciseId) : null

  useEffect(() => {
    if (!started) return
    const id = setInterval(() => {
      setElapsed((e) => e + 1)
      setLeft((t) => {
        if (t <= 1) {
          if (phase === 'rest') {
            if (state.settings?.haptics !== false && typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate([18, 30, 18])
            }
            if (state.settings?.restBeep !== false) {
              const stage = document.querySelector('.train-stage')
              stage?.classList.add('rest-done')
              window.setTimeout(() => stage?.classList.remove('rest-done'), 420)
            }
            setPhase('work')
          }
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [started, phase, state.settings?.haptics, state.settings?.restBeep])

  useEffect(() => {
    if (!started) return
    document.querySelector('.main')?.scrollTo({ top: 0 })
  }, [started])

  useEffect(() => {
    if (!block) return
    setDraft({
      weight: overload?.nextWeight || 20,
      reps: overload?.nextReps || block.reps,
      rpe: 7,
    })
  }, [block?.exerciseId, block?.reps, overload?.nextReps, overload?.nextWeight])

  const start = () => {
    setStarted(true)
    setPhase('work')
    setLeft(0)
    setElapsed(0)
    if (block) {
      setDraft({
        weight: overload?.nextWeight || 20,
        reps: overload?.nextReps || block.reps,
        rpe: 7,
      })
    }
  }

  const endSession = () => {
    setStarted(false)
    setIdx(0)
    setSetNo(1)
    setPhase('work')
    setLeft(0)
  }

  const logSet = () => {
    if (!block) return
    addLog({
      at: Date.now(),
      exerciseId: block.exerciseId,
      name: block.name,
      targetReps: block.reps,
      unit: block.unit,
      sets: [{ ...draft, set: setNo }],
    })
    if (setNo >= block.sets) {
      if (idx + 1 >= planned.exercises.length) {
        addSession({ at: Date.now(), name: planned.name, minutes: Math.round(elapsed / 60) })
        endSession()
        return
      }
      setIdx(idx + 1)
      setSetNo(1)
    } else {
      setSetNo(setNo + 1)
    }
    setPhase('rest')
    setLeft(block.rest)
  }

  const restHint = useMemo(() => {
    if (phase !== 'rest') return 'Working set'
    if (left > 40) return 'Walk, shake, do not scroll'
    if (left > 15) return 'Re-brace. Next set soon.'
    return 'Step in.'
  }, [phase, left])

  const totals = useMemo(() => {
    if (!planned) return { sets: 0, done: 0, minutes: 0 }
    const sets = planned.exercises.reduce((s, ex) => s + (ex.sets || 0), 0)
    const done = planned.exercises.slice(0, idx).reduce((s, ex) => s + (ex.sets || 0), 0) + Math.max(0, setNo - 1)
    const minutes = Math.max(
      12,
      Math.round(
        planned.exercises.reduce((sum, ex) => {
          const work = ex.unit === 'sec' ? ex.reps : 45
          return sum + ex.sets * (work + (ex.rest || 60))
        }, 0) / 60
      )
    )
    return { sets, done, minutes }
  }, [planned, idx, setNo])

  const hour = String(planned?.hour ?? state.profile.sessionHour ?? 7).padStart(2, '0')
  const restPct = phase === 'rest' && block?.rest ? Math.max(0, Math.min(1, left / block.rest)) : 0

  if (!planned) {
    return (
      <div className="page train-page">
        <header className="train-page-head">
          <p className="kicker">Train</p>
          <h2 className="display">No plan yet.</h2>
          <p className="train-page-sub">Finish onboarding so we can hang a clock on the wall.</p>
        </header>
        <Link to="/" className="btn btn-primary btn-block">
          Back home
        </Link>
      </div>
    )
  }

  const clock = phase === 'rest' ? formatClock(left) : formatClock(elapsed)
  const ring = phase === 'rest' ? restPct * 100 : totals.sets ? (totals.done / totals.sets) * 100 : 0
  const progressPct = totals.sets ? Math.round((totals.done / totals.sets) * 100) : 0

  return (
    <div className={`page train-page${started ? ' live' : ''}`}>
      {!started ? (
        <header className="train-page-head">
          <p className="kicker">
            Train · {planned.weekday} · {hour}:00
          </p>
          <h2 className="display">{planned.name}</h2>
          <p className="train-page-sub">{planned.focus || 'A programmed session. Film the first compound if the pattern feels noisy.'}</p>
        </header>
      ) : (
        <header className="train-page-head train-page-head-live">
          <p className="kicker">Live session</p>
          <h2 className="display">{planned.name}</h2>
        </header>
      )}

      {started && block && (
        <section className={`train-stage ${phase === 'rest' ? 'resting' : ''}`}>
          <div className="train-stage-top">
            <span className={`train-phase ${phase}`}>{phase === 'rest' ? 'Rest' : 'Work'}</span>
            <span className="train-stage-spacer" aria-hidden="true" />
            <button type="button" className="train-hud-end" onClick={endSession}>
              End
            </button>
          </div>
          <div className="train-stage-clock" style={{ '--ring': `${ring}%` }}>
            <i aria-hidden="true" />
            <strong>{clock}</strong>
            <span>{phase === 'rest' ? 'remaining' : 'elapsed'}</span>
          </div>
          <div className="train-stage-meta">
            <b>{block.name}</b>
            <em>
              Set {setNo} / {block.sets} · {restHint}
            </em>
          </div>
          <div className="train-sets" aria-label="Set progress">
            {Array.from({ length: block.sets }, (_, i) => (
              <i key={i} className={i + 1 < setNo ? 'done' : i + 1 === setNo ? 'on' : ''} />
            ))}
          </div>
        </section>
      )}

      {!started && (
        <section className="card train-hero-card">
          <div className="train-hero-head">
            <div className="between">
              <span className="tag train-day-tag">{planned.weekday}</span>
              <span className="tiny train-hero-meta">
                {totals.minutes} min · {planned.exercises.length} lifts · {totals.sets} sets
              </span>
            </div>
            <div className="train-hero-stats">
              <div>
                <strong>{planned.exercises.length}</strong>
                <span>Exercises</span>
              </div>
              <div>
                <strong>{totals.sets}</strong>
                <span>Total sets</span>
              </div>
              <div>
                <strong>{totals.minutes}</strong>
                <span>Est. min</span>
              </div>
            </div>
          </div>
          <button className="btn btn-block train-hero-cta" type="button" onClick={start}>
            <Icon name="play" size={16} /> Start session
          </button>
        </section>
      )}

      <section className="card train-order-card">
        <div className="between train-order-head">
          <p className="kicker">Session order</p>
          <span className="tiny train-order-meta">
            {started ? `${totals.done}/${totals.sets} sets` : `${totals.sets} sets`}
          </span>
        </div>
        <div className="train-group">
          {planned.exercises.map((ex, i) => {
            const meta = EXERCISE_MAP[ex.exerciseId]
            const status = i < idx ? 'done' : i === idx && started ? 'now' : 'next'
            return (
              <div key={ex.exerciseId} className={`train-group-row ${status}`}>
                <span className="train-group-index">{String(i + 1).padStart(2, '0')}</span>
                <span className="train-group-ico">
                  {status === 'done' ? (
                    <Icon name="check" size={15} />
                  ) : (
                    <Icon name={patternIcon(meta?.pattern)} size={15} />
                  )}
                </span>
                <div className="train-group-copy">
                  <b>{ex.name}</b>
                  <span>{formatWork(ex)}</span>
                </div>
                {status === 'now' && <span className="train-group-badge">Now</span>}
              </div>
            )
          })}
        </div>
      </section>

      <section className="card train-log-card">
        <div className="between train-log-head">
          <p className="kicker">Log this set</p>
          {exercise && (
            <Link className="tiny train-film" to={`/lab?ex=${exercise.id}`}>
              Film it
            </Link>
          )}
        </div>
        {exercise && <p className="train-cue">{exercise.cues?.[0] || exercise.standardPose}</p>}
        <div className="train-steps">
          <Stepper
            label={`Weight ${loadUnit(units)}`}
            value={useLb ? +(draft.weight * 2.20462).toFixed(1) : draft.weight}
            step={useLb ? 5 : 2.5}
            min={0}
            onChange={(weight) => setDraft({ ...draft, weight: fromDisplayLoad(weight, units) })}
          />
          <Stepper
            label={block?.unit === 'sec' ? 'Seconds' : 'Reps'}
            value={draft.reps}
            step={1}
            min={1}
            onChange={(reps) => setDraft({ ...draft, reps })}
          />
          <Stepper
            label="Effort"
            value={draft.rpe}
            step={1}
            min={1}
            max={10}
            onChange={(rpe) => setDraft({ ...draft, rpe })}
          />
        </div>
        {overload && (
          <p className="train-overload">
            <b>{overload.title}.</b> {overload.copy}
          </p>
        )}
        {started && (
          <p className="tiny train-progress-note">{progressPct}% of session volume logged</p>
        )}
        <button className="btn btn-block train-log-cta" disabled={!started} onClick={logSet}>
          {started ? `Save set · rest ${block?.rest}s` : 'Start the session to log'}
        </button>
        {exercise?.alternatives?.length ? (
          <p className="tiny muted train-swap">
            Swap: {exercise.alternatives.map((id) => EXERCISE_MAP[id]?.name).filter(Boolean).join(' · ')}
          </p>
        ) : null}
      </section>
    </div>
  )
}
