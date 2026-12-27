import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { formatWork, todaySession, WEEKDAYS } from '../lib/plans'
import { prsFrom, suggestOverload, streakWeeks, weeklyStats } from '../lib/overload'
import { EXERCISE_MAP } from '../data/exercises'
import { formatLoad, toDisplayLoad } from '../lib/units'
import { directedAdvice, trainingSnapshot } from '../lib/statsAdvice'
import { Icon } from '../lib/icons'
import TodayActivity from '../components/TodayActivity'
import { weeklyPresentation } from '../lib/demoData'

const GOAL_LABEL = {
  hypertrophy: 'Build muscle',
  strength: 'Get stronger',
  conditioning: 'Conditioning',
  habit: 'Build the habit',
}

const QUICK_ACTIONS = [
  { to: '/lab', icon: 'scan', label: 'Form Lab', desc: 'Film a set, get scored' },
  { to: '/coach', icon: 'spark', label: 'AI Coach', desc: 'Cueing & load advice' },
  { to: '/library', icon: 'book', label: 'Library', desc: 'Plans & movements' },
]

const RECOVERY_PICKS = [
  { label: 'Hip + ankle mobility', meta: '8 min', to: '/library' },
  { label: 'Easy walk outside', meta: '20 min', to: '/library' },
  { label: 'Downshift before bed', meta: 'Sleep 7h+', to: '/coach' },
]

export default function Home() {
  const { state } = useApp()
  const nav = useNavigate()
  const today = todaySession(state.plan)
  const firstId = today?.exercises?.[0]?.exerciseId
  const overload = today && firstId ? suggestOverload(state.logs, firstId) : null
  const hour = today ? String(today.hour).padStart(2, '0') : null
  const now = new Date()
  const weekday = WEEKDAYS[now.getDay() === 0 ? 6 : now.getDay() - 1]
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening'

  const sessionMeta = useMemo(() => {
    if (!today) return null
    const sets = today.exercises.reduce((sum, ex) => sum + (ex.sets || 0), 0)
    const minutes = Math.max(
      12,
      Math.round(
        today.exercises.reduce((sum, ex) => {
          const work = ex.unit === 'sec' ? ex.reps : 45
          return sum + ex.sets * (work + (ex.rest || 60))
        }, 0) / 60
      )
    )
    return { sets, minutes, lifts: today.exercises.length }
  }, [today])

  const units = state.settings?.units === 'lb' ? 'lb' : 'kg'
  const { demo: weekDemo, stats: weekStats, snapshot: snap } = weeklyPresentation(state, weeklyStats(state.logs), trainingSnapshot(state))
  const sampleLabel = 'Demo'
  const coachTips = directedAdvice(state).slice(0, 2)
  const targetDays = state.plan?.sessions?.length || 0
  const streak = streakWeeks(state.sessions.length ? state.sessions : state.logs.map((l) => ({ at: l.at })))
  const prEntries = Object.entries(state.prs || prsFrom(state.logs)).slice(0, 4)
  const profile = state.profile || {}
  const volDeltaLabel =
    snap.volDelta == null ? 'No prior week' : `${snap.volDelta > 0 ? '+' : ''}${snap.volDelta}% vs last week`
  const lastReport = state.lastReport
  const lastLog = state.logs[state.logs.length - 1]

  const weekDial = useMemo(() => {
    const byDay = Object.fromEntries((state.plan?.sessions || []).map((s) => [s.weekday, s]))
    return WEEKDAYS.map((day) => ({ day, session: byDay[day] || null }))
  }, [state.plan])

  useEffect(() => {
    if (window.location.hash !== '#home-stats') return
    document.getElementById('home-stats')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  return (
    <div className="page home-page">
      <header className="home-intro">
        <p className="home-intro-date">
          {now.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </p>
        <p className="home-intro-greeting">{greeting},</p>
        <h1>{state.profile.name || 'Athlete'}.</h1>
        {today ? (
          <div className="home-intro-session accent-dark">
            <span className="home-intro-session-name">{today.name}</span>
            <span className="home-intro-session-meta">
              {weekday} · {hour}:00
              {sessionMeta ? ` · ${sessionMeta.minutes} min` : ''}
            </span>
          </div>
        ) : (
          <p className="home-intro-rest">Rest day — recovery still counts.</p>
        )}
      </header>

      <Link to="/lab" className="home-spotlight accent-dark">
        <span className="home-spotlight-icon" aria-hidden="true">
          <Icon name="scan" size={20} />
        </span>
        <span className="home-spotlight-copy">
          <span className="home-spotlight-kicker">Form Lab</span>
          <b>{lastReport ? 'Review your last capture' : 'Film your next set'}</b>
          <span>
            {lastReport
              ? `${EXERCISE_MAP[lastReport.exerciseId]?.name || 'Movement'} · ${lastReport.score}/100`
              : 'AI scores depth, brace, and knee track'}
          </span>
        </span>
        <Icon name="chevron" size={16} />
      </Link>

      <div className="home-sheet">
        <section className="card home-today-card">
          <div className="home-today-head">
            <div className="between">
              <span className="tag home-today">{today ? 'Today' : 'Recovery'}</span>
              {sessionMeta && (
                <span className="home-today-meta">
                  {sessionMeta.minutes} min · {sessionMeta.lifts} lifts · {sessionMeta.sets} sets
                </span>
              )}
            </div>
            <h2 className="home-today-title">{today ? today.name : 'Make room to recover'}</h2>
            <p className="home-today-focus">
              {today ? today.focus : 'No programmed session. Walk, sleep, and stay loose.'}
            </p>
          </div>

          <button className="btn btn-block home-today-cta" onClick={() => nav(today ? '/train' : '/library')}>
            <Icon name="play" size={18} /> {today ? 'Start session' : 'Browse library'}
          </button>

          {today ? (
            <div className="home-session-list">
              {today.exercises.map((ex, i) => (
                <div className={`home-session-row ${i === 0 ? 'is-now' : ''}`} key={ex.exerciseId}>
                  <span className="home-session-index">{i + 1}</span>
                  <div>
                    <p className="home-session-name">{ex.name}</p>
                    <p className="home-session-detail">{formatWork(ex)}</p>
                    {EXERCISE_MAP[ex.exerciseId]?.pattern && (
                      <p className="home-session-pattern">{EXERCISE_MAP[ex.exerciseId].pattern}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <ul className="home-recovery-list">
              {RECOVERY_PICKS.map((item) => (
                <li key={item.label}>
                  <button type="button" className="home-recovery-row" onClick={() => nav(item.to)}>
                    <span>{item.label}</span>
                    <em>{item.meta}</em>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {today && overload && (
            <div className="home-overload-tip accent-dark">
              <b>{overload.title}</b>
              <span>{overload.copy}</span>
            </div>
          )}


        </section>

        <TodayActivity />

        <section className="card home-overview-card" id="home-stats">
          <div className="home-overview-head between">
            <div>
              <p className="home-overview-kicker">Training pulse</p>
              <h3 className="home-section-title">Your week, in numbers {weekDemo && <span className="demo-badge">{sampleLabel}</span>}</h3>
            </div>
            <span className="home-stats-goal">{GOAL_LABEL[profile.goal] || 'Training'}</span>
          </div>
          <p className="home-overview-profile">
            {profile.experience || 'beginner'} · {targetDays || snap.targetDays} days · {profile.equipment || 'home'}
            {snap.bmi ? ` · BMI ${snap.bmi}` : ''}
          </p>
          <div className="home-stats-grid">
            <div className="home-stats-item">
              <b>
                {weekStats.days}
                <em>/{targetDays || snap.targetDays}</em>
              </b>
              <span>Days logged</span>
            </div>
            <div className="home-stats-item">
              <b>{toDisplayLoad(weekStats.volume, units)}</b>
              <span>Volume ({units})</span>
            </div>
            <div className="home-stats-item">
              <b>{snap.sets}</b>
              <span>Sets</span>
            </div>
            <div className="home-stats-item">
              <b>{snap.formScore ?? '—'}</b>
              <span>Form score</span>
            </div>
            <div className="home-stats-item">
              <b>{snap.minutes || Math.round(snap.sets * 2.4)}</b>
              <span>Minutes</span>
            </div>
            <div className="home-stats-item">
              <b>{weekStats.sessions}</b>
              <span>Sessions</span>
            </div>
            <div className="home-stats-item">
              <b>{snap.avgRpe == null ? '—' : snap.avgRpe.toFixed(1)}</b>
              <span>Avg effort</span>
            </div>
            <div className="home-stats-item">
              <b>{snap.volDelta == null ? '—' : `${snap.volDelta > 0 ? '+' : ''}${snap.volDelta}%`}</b>
              <span>Vs last week</span>
            </div>
          </div>
          <div className="home-overview-meta">
            <span>{weekDemo ? 'Sample week · no workouts logged yet' : streak > 0 ? `${streak} week streak` : 'Start your streak'}</span>
            <span>{volDeltaLabel}</span>
          </div>
        </section>

        {!weekDemo && coachTips.map((coachTip) => (
          <article className="card home-panel-card home-coach-card accent-dark" key={`${coachTip.tag}-${coachTip.title}`}>
            <p className="kicker">{coachTip.tag} insight</p>
            <h3 className="home-panel-title">{coachTip.title}</h3>
            <p className="muted">{coachTip.why}</p>
            {coachTip.do && <p className="home-panel-do">{coachTip.do}</p>}
            <Link to={coachTip.to || '/coach'} className="home-panel-link">
              {coachTip.link || 'Open coach'} <Icon name="chevron" size={16} />
            </Link>
          </article>
        ))}

        {lastReport && (
          <article className="card home-panel-card home-lab-card accent-dark">
            <div className="between">
              <p className="kicker">Last Form Lab capture</p>
              <span className="home-lab-score">{lastReport.score}/100</span>
            </div>
            <h3 className="home-panel-title">{EXERCISE_MAP[lastReport.exerciseId]?.name || 'Movement check'}</h3>
            <p className="muted">
              {lastReport.faults?.[0]?.title
                ? `Focus: ${lastReport.faults[0].title.toLowerCase()}`
                : 'Pattern held up on the last film.'}
            </p>
            <Link to={`/lab?ex=${lastReport.exerciseId || ''}`} className="home-panel-link">
              Re-film or review <Icon name="chevron" size={16} />
            </Link>
          </article>
        )}

        <nav className="home-action-grid" aria-label="Quick actions">
          {QUICK_ACTIONS.map((action) => (
            <Link key={action.to} to={action.to} className="home-action-tile">
              <span className="home-action-icon" aria-hidden="true">
                <Icon name={action.icon} size={22} />
              </span>
              <b>{action.label}</b>
              <span>{action.desc}</span>
            </Link>
          ))}
        </nav>

        <section className="card home-accent-card">
          <div className="home-accent-head between">
            <h3 className="home-section-title">Recent wins</h3>
            <Link to="/train" className="home-week-link">
              Log session
            </Link>
          </div>
          {lastLog ? (
            <p className="home-accent-line">
              Last log · <b>{lastLog.name}</b> · {lastLog.sets?.length || 0} sets ·{' '}
              {new Date(lastLog.at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </p>
          ) : (
            <p className="home-accent-line">No sets logged yet — start today’s session to populate this feed.</p>
          )}
          {prEntries.length > 0 ? (
            <ul className="home-pr-list">
              {prEntries.map(([id, pr]) => (
                <li key={id}>
                  <b>{pr.name}</b>
                  <span>
                    {formatLoad(pr.weight, units)} × {pr.reps}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="home-accent-line home-accent-empty">Personal records appear after your first logged lifts.</p>
          )}
        </section>

        <section className="card home-week-card" id="home-week">
          <div className="between home-week-head">
            <h3 className="home-section-title">Plan this week</h3>
            <Link to="/library" className="home-week-link">
              Edit plan
            </Link>
          </div>

          <div className="home-week-dial" aria-label="Training days this week">
            {weekDial.map(({ day, session }) => {
              const isToday = day === weekday
              return (
                <div
                  key={day}
                  className={`home-week-day ${isToday ? 'is-today' : ''} ${session ? 'has-session' : ''}`}
                  aria-current={isToday ? 'date' : undefined}
                >
                  <span>{day.slice(0, 1)}</span>
                  <i className="home-week-marker" aria-hidden="true" />
                </div>
              )
            })}
          </div>

          <div className="home-week-list">
            {(state.plan?.sessions || []).map((s) => {
              const isToday = s.weekday === weekday
              return (
                <div key={s.id} className={`home-week-row ${isToday ? 'is-today' : ''}`}>
                  <span className="home-week-row-day">{s.weekday}</span>
                  <div className="home-week-row-body">
                    <b>{s.name}</b>
                    <span className="home-week-row-focus">{s.focus}</span>
                    <span>
                      {s.exercises.map((ex) => ex.name).join(' · ')} · {String(s.hour).padStart(2, '0')}:00
                    </span>
                  </div>
                  {isToday ? <span className="home-week-badge">Today</span> : null}
                </div>
              )
            })}
          </div>

          {targetDays > 0 && (
            <p className="home-week-foot">
              <span>
                {weekStats.days}/{targetDays} days {weekDemo ? `· ${sampleLabel}` : 'logged'}
              </span>
              <span>{formatLoad(weekStats.volume, units)} volume</span>
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
