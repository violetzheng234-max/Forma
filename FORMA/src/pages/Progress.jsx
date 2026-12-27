import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { prsFrom, streakWeeks, weeklyStats, weeklyVolumeSeries } from '../lib/overload'
import { Sparkline } from '../components/Draw'
import { volumeOf } from '../lib/storage'
import { EXERCISE_MAP } from '../data/exercises'
import { directedAdvice, trainingSnapshot } from '../lib/statsAdvice'
import { formatLoad, toDisplayLoad } from '../lib/units'
import { Icon, patternIcon } from '../lib/icons'

const GOAL_LABEL = {
  hypertrophy: 'Build muscle',
  strength: 'Get stronger',
  conditioning: 'Conditioning',
  habit: 'Build the habit',
}

const ADVICE_ART = {
  form: '/advice/form.png',
  tissue: '/advice/tissue.png',
  frequency: '/advice/frequency.png',
  recruit: '/advice/recruit.png',
  balance: '/advice/balance.png',
  load: '/advice/load.png',
  recovery: '/advice/recovery.png',
  volume: '/advice/volume.png',
  dose: '/advice/dose.png',
  watch: '/advice/watch.png',
  next: '/advice/next.png',
}

const MIX_ROWS = [
  { name: 'Squat / lunge', icon: 'squat' },
  { name: 'Hinge', icon: 'hinge' },
  { name: 'Press', icon: 'press' },
  { name: 'Pull', icon: 'pull' },
  { name: 'Core', icon: 'core' },
]

const LAB_ART = {
  squat: '/advice/form.png',
  lunge: '/advice/form.png',
  hinge: '/advice/recruit.png',
  press: '/advice/load.png',
  pull: '/advice/balance.png',
  core: '/advice/tissue.png',
  gait: '/advice/frequency.png',
}

function formBand(score) {
  if (score >= 84) return 'Solid'
  if (score >= 70) return 'Close'
  if (score >= 54) return 'Fix'
  return 'Rebuild'
}

function FormScoreRing({ score }) {
  const n = Number(score) || 0
  const r = 33
  const c = 2 * Math.PI * r
  const dash = (Math.max(0, Math.min(100, n)) / 100) * c
  return (
    <div className="lab-last-ring" aria-label={`Form score ${n} of 100`}>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle className="lab-last-track" cx="40" cy="40" r={r} />
        <circle
          className="lab-last-fill"
          cx="40"
          cy="40"
          r={r}
          strokeDasharray={`${dash} ${c}`}
          transform="rotate(-90 40 40)"
        />
      </svg>
      <b>{n}</b>
    </div>
  )
}

export default function Progress({ embedded = false, compact = false, hideHeader = false }) {
  const { state } = useApp()
  const units = state.settings?.units === 'lb' ? 'lb' : 'kg'
  const stats = weeklyStats(state.logs)
  const snap = trainingSnapshot(state)
  const advice = directedAdvice(state)
  const prs = Object.values(state.prs || prsFrom(state.logs))
  const volSeries = weeklyVolumeSeries(state.logs, 6)
  const days = new Set(state.logs.map((l) => new Date(l.at).toDateString())).size
  const totalVol = state.logs.reduce((s, l) => s + volumeOf(l), 0)
  const weeks = streakWeeks(state.sessions.length ? state.sessions : state.logs.map((l) => ({ at: l.at })))
  const lifts = Object.values(
    state.logs.reduce((acc, l) => {
      acc[l.exerciseId] = acc[l.exerciseId] || { id: l.exerciseId, name: l.name, n: 0, vol: 0 }
      acc[l.exerciseId].n += 1
      acc[l.exerciseId].vol += volumeOf(l)
      return acc
    }, {})
  ).sort((a, b) => b.vol - a.vol)
  const mixVol = Object.fromEntries((snap.patterns || []).map((p) => [p.name, p.vol]))
  const mixRows = [
    ...MIX_ROWS.map((row) => ({ ...row, vol: mixVol[row.name] || 0 })),
    ...(snap.patterns || [])
      .filter((p) => !MIX_ROWS.some((row) => row.name === p.name))
      .map((p) => ({ name: p.name, icon: 'body', vol: p.vol })),
  ]
  const mixTotal = mixRows.reduce((s, r) => s + r.vol, 0)
  const mixMax = Math.max(1, ...mixRows.map((r) => r.vol))
  const report = state.lastReport
  const profile = state.profile || {}

  return (
    <div className={embedded ? 'home-stats' : 'page stats-page'} id="home-stats">
      {!embedded && (
      <header className="page-head">
        <div>
          <p className="kicker">Stats · {GOAL_LABEL[profile.goal] || 'Training'}</p>
          <h2 className="display">{profile.name || 'Athlete'}.</h2>
          <p className="sub" style={{ marginTop: 8 }}>
            {profile.experience || 'beginner'} · {snap.targetDays} days · {profile.equipment || 'home'}
            {snap.bmi ? ` · BMI ${snap.bmi}` : ''}
            {snap.weightKg ? ` · ${formatLoad(snap.weightKg, units)}` : ''}
          </p>
        </div>
      </header>
      )}
      {embedded && !compact && (
        <div className="between" style={{ marginBottom: 10 }}>
          <h3 className="serif" style={{ fontSize: 22 }}>
            Stats
          </h3>
          <span className="tiny muted">
            {GOAL_LABEL[profile.goal] || 'Training'}
          </span>
        </div>
      )}

      {compact && !hideHeader && (
        <div className="home-stats-head between">
          <h3 className="home-section-title">This week</h3>
          <span className="tiny home-stats-goal">{GOAL_LABEL[profile.goal] || 'Training'}</span>
        </div>
      )}

      {compact ? (
        <div className="home-stats-rail" id={embedded ? 'home-stats' : undefined}>
          <div className="home-stats-item">
            <b>
              {stats.days}
              <em>/{snap.targetDays}</em>
            </b>
            <span>Days</span>
          </div>
          <div className="home-stats-item">
            <b>{toDisplayLoad(stats.volume, units)}</b>
            <span>Volume</span>
          </div>
          <div className="home-stats-item">
            <b>{snap.sets}</b>
            <span>Sets</span>
          </div>
          <div className="home-stats-item">
            <b>{snap.formScore ?? '—'}</b>
            <span>Form</span>
          </div>
        </div>
      ) : (
      <div className="grid stats-2" style={{ marginBottom: 12 }}>
        <article className="card stat">
          <b>
            {stats.days}
            <em>/{snap.targetDays}</em>
          </b>
          <span>Days</span>
        </article>
        <article className="card stat">
          <b>{toDisplayLoad(stats.volume, units)}</b>
          <span>Volume</span>
        </article>
        <article className="card stat">
          <b>{snap.sets}</b>
          <span>Sets</span>
        </article>
        <article className="card stat">
          <b>{snap.formScore ?? '—'}</b>
          <span>Form score</span>
        </article>
        <article className="card stat">
          <b>{snap.volDelta == null ? '—' : `${snap.volDelta > 0 ? '+' : ''}${snap.volDelta}%`}</b>
          <span>Vs last week</span>
        </article>
        <article className="card stat">
          <b>{snap.avgRpe == null ? '—' : snap.avgRpe.toFixed(1)}</b>
          <span>Avg effort</span>
        </article>
        <article className="card stat">
          <b>{snap.minutes || Math.round(snap.sets * 2.4)}</b>
          <span>Minutes this week</span>
        </article>
        <article className="card stat">
          <b>{state.watch?.heartRate || '—'}</b>
          <span>{state.watch?.connected ? 'Live heart rate' : 'Watch offline'}</span>
        </article>
      </div>
      )}

      {!compact && (
      <>
      <section className="card ink stats-advice">
        <p className="kicker">Directed advice</p>
        <h3 className="serif">What to change next.</h3>
        <p className="tiny" style={{ margin: '6px 0 14px' }}>
          Built from this week’s logs, your goal, and the last Form Lab capture.
        </p>
        <div className="advice-list">
          {advice.map((a) => (
            <article key={a.title} className="advice">
              <div className="advice-copy">
                <span className="advice-tag">{a.tag}</span>
                <b>{a.title}</b>
                <p>{a.why}</p>
                <p className="advice-do">{a.do}</p>
                {a.to && (
                  <Link className="advice-link" to={a.to}>
                    {a.link} →
                  </Link>
                )}
              </div>
              <img
                className="advice-art"
                src={ADVICE_ART[a.tag.toLowerCase()] || ADVICE_ART.next}
                alt=""
                aria-hidden="true"
              />
            </article>
          ))}
        </div>
      </section>

      <section className="card lab-last" style={{ marginTop: 12 }}>
        <div className="between">
          <p className="kicker">Last Form Lab</p>
          <Link className="tiny train-film" to={report ? `/lab?ex=${report.exerciseId}` : '/lab'}>
            {report ? 'Re-film' : 'Open lab'}
          </Link>
        </div>
        {report ? (
          <>
            <div className="lab-last-hero">
              <FormScoreRing score={report.score} />
              <div className="lab-last-copy">
                <h3 className="serif">{snap.exercise?.name || 'Capture'}</h3>
                <div className="lab-last-chips">
                  <span className="lab-chip is-band">{formBand(report.score)}</span>
                  {report.phase ? <span className="lab-chip">{report.phase}</span> : null}
                  {(report.motion || '')
                    .split(' · ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((bit) => (
                      <span key={bit} className="lab-chip">
                        {bit}
                      </span>
                    ))}
                </div>
              </div>
              <img
                className="lab-last-art"
                src={LAB_ART[patternIcon(snap.exercise?.pattern)] || LAB_ART.squat}
                alt=""
                aria-hidden="true"
              />
            </div>
            <div className="lab-last-body">
              {(report.faults || []).slice(0, 2).map((f) => (
                <div key={f.title} className="stats-fault lab-last-fault">
                  <div className="lab-last-fault-top">
                    <Icon name={patternIcon(snap.exercise?.pattern)} size={16} />
                    <b>{f.title}</b>
                    <em>{f.score}</em>
                  </div>
                  <div className="meter warn">
                    <i style={{ width: `${Math.max(8, Math.min(100, f.score || 0))}%` }} />
                  </div>
                  <p className="tiny muted">{f.issue}</p>
                </div>
              ))}
              {(report.muscles || [])
                .filter((m) => m.status !== 'on-target')
                .slice(0, 2)
                .map((m) => (
                  <div key={m.name} className="lab-last-muscle">
                    <div className="between tiny">
                      <span>{m.name}</span>
                      <span>{m.estimated}%</span>
                    </div>
                    <div className={`meter ${m.status === 'underactive' ? 'warn' : 'lime'}`}>
                      <i style={{ width: `${Math.max(6, Math.min(100, m.estimated || 0))}%` }} />
                    </div>
                  </div>
                ))}
            </div>
          </>
        ) : (
          <div className="lab-last-empty">
            <img className="lab-last-art" src={LAB_ART.squat} alt="" aria-hidden="true" />
            <p className="muted">No capture yet. Film one lift so advice can use a skeleton, not a guess.</p>
          </div>
        )}
      </section>

      <section className="card mix-card" style={{ marginTop: 12 }}>
        <div className="between">
          <p className="kicker">Pattern mix</p>
          {mixTotal ? (
            <span className="tiny muted">{formatLoad(mixTotal, units)} total</span>
          ) : null}
        </div>
        {mixTotal ? (
          <div className="mix-chart">
            <div className="mix-stack" aria-hidden="true">
              {mixRows.map((row, i) =>
                row.vol > 0 ? (
                  <i
                    key={row.name}
                    className={`mix-seg s${i % 5}`}
                    style={{ flexGrow: row.vol }}
                  />
                ) : null
              )}
            </div>
            <div className="mix-rows">
              {mixRows.map((row, i) => {
                const share = Math.round((row.vol / mixTotal) * 100)
                return (
                  <div key={row.name} className="mix-row">
                    <div className="mix-row-top">
                      <span className="mix-name">
                        <Icon name={row.icon} size={14} />
                        {row.name}
                      </span>
                      <span className="mix-val">
                        <em>{share}%</em>
                        {formatLoad(row.vol, units)}
                      </span>
                    </div>
                    <div className="mix-track">
                      <i className={`s${i % 5}`} style={{ width: `${Math.max(row.vol ? 4 : 0, (row.vol / mixMax) * 100)}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <p className="muted" style={{ marginTop: 12 }}>Log sets and the squat / hinge / press / pull split appears here.</p>
        )}
      </section>

      <div className="grid grid-2" style={{ marginTop: 12 }}>
        <section className="card vol-card">
          <div className="between">
            <p className="kicker">Volume trend</p>
            <span className={`vol-delta ${snap.volDelta == null ? '' : snap.volDelta >= 0 ? 'is-up' : 'is-down'}`}>
              {snap.volDelta == null ? '—' : `${snap.volDelta > 0 ? '+' : ''}${snap.volDelta}%`}
            </span>
          </div>
          <Sparkline
            points={volSeries.map((w) => w.volume)}
            labels={volSeries.map((w) => w.label)}
          />
          <div className="vol-legend">
            <div>
              <span>This week</span>
              <b>{formatLoad(stats.volume, units)}</b>
            </div>
            <div>
              <span>Last week</span>
              <b>{formatLoad(stats.lastVol, units)}</b>
            </div>
          </div>
        </section>
        <section className="card">
          <p className="kicker">Career</p>
          <div className="stack" style={{ marginTop: 10 }}>
            <div className="between tiny"><span>Training days</span><b>{days}</b></div>
            <div className="between tiny"><span>Weeks touched</span><b>{weeks}</b></div>
            <div className="between tiny"><span>Lifetime volume</span><b>{formatLoad(totalVol, units)}</b></div>
            <div className="between tiny"><span>Lifts with a PR</span><b>{prs.length}</b></div>
          </div>
        </section>
      </div>

      <section className="card" style={{ marginTop: 12 }}>
        <p className="kicker">Personal records</p>
        <div className="stack" style={{ marginTop: 12 }}>
          {prs.length ? (
            prs.slice(0, 8).map((p) => (
              <div className="between" key={p.name}>
                <span>{p.name}</span>
                <b className="tiny">
                  {formatLoad(p.weight, units)} · {p.reps} reps
                </b>
              </div>
            ))
          ) : (
            <p className="muted">Log a working set to mint the first record.</p>
          )}
        </div>
      </section>

      <section className="card" style={{ marginTop: 12 }}>
        <p className="kicker">Session log</p>
        <div className="stack" style={{ marginTop: 12 }}>
          {state.logs.length ? (
            [...state.logs].reverse().slice(0, 10).map((l) => (
              <div className="between log-line" key={l.at + l.exerciseId}>
                <div>
                  <b>{l.name}</b>
                  <p className="tiny muted">
                    {(l.sets || []).length} {(l.sets || []).length === 1 ? 'set' : 'sets'} · {new Date(l.at).toLocaleDateString('en-US')}
                  </p>
                </div>
                <span className="tiny">
                  {(l.sets || [])
                    .map((s) => `${formatLoad(s.weight, units)} × ${s.reps} · RPE ${s.rpe}`)
                    .join(' · ')}
                </span>
              </div>
            ))
          ) : (
            <p className="muted">History appears as soon as you save a working set.</p>
          )}
        </div>
      </section>

      <section className="card" style={{ marginTop: 12 }}>
        <p className="kicker">Strength mix</p>
        <div className="stack" style={{ marginTop: 14 }}>
          {lifts.length ? (
            lifts.map((l) => (
              <div key={l.id}>
                <div className="between tiny">
                  <span>{l.name}</span>
                  <span>{formatLoad(l.vol, units)} · {l.n} logs</span>
                </div>
                <div className="meter lime">
                  <i style={{ width: `${Math.min(100, (l.vol / (lifts[0].vol || 1)) * 100)}%` }} />
                </div>
              </div>
            ))
          ) : (
            <p className="muted">No lift history yet. {EXERCISE_MAP['back-squat'].name} is waiting.</p>
          )}
        </div>
      </section>
      </>
      )}
    </div>
  )
}
