import { Link, useParams } from 'react-router-dom'
import { EXERCISES, EXERCISE_MAP, MUSCLE_GROUPS } from '../data/exercises'
import { formatWork } from '../lib/plans'
import { useMemo, useState } from 'react'
import { Icon, muscleIcon } from '../lib/icons'

export default function Library() {
  const [q, setQ] = useState('')
  const [muscle, setMuscle] = useState('All')
  const list = useMemo(() => {
    return EXERCISES.filter((e) => {
      const hit = e.name.toLowerCase().includes(q.toLowerCase()) || e.pattern.toLowerCase().includes(q.toLowerCase())
      const m = muscle === 'All' || e.primary.includes(muscle) || e.secondary.includes(muscle)
      return hit && m
    })
  }, [q, muscle])

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Movement library</p>
          <h2 className="display">Standard poses.</h2>
        </div>
        <input
          className="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a lift"
        />
      </header>
      <div className="lab-filter-wrap">
        <button type="button" className={`lab-tag lab-filter ${muscle === 'All' ? 'on' : ''}`} onClick={() => setMuscle('All')}>
          <span className="lab-tag-ico">
            <Icon name={muscleIcon('All')} size={14} />
          </span>
          <span className="lab-tag-copy">
            <b>All</b>
          </span>
        </button>
        {MUSCLE_GROUPS.map((m) => (
          <button key={m} type="button" className={`lab-tag lab-filter ${muscle === m ? 'on' : ''}`} onClick={() => setMuscle(m)}>
            <span className="lab-tag-ico">
              <Icon name={muscleIcon(m)} size={14} />
            </span>
            <span className="lab-tag-copy">
              <b>{m}</b>
            </span>
          </button>
        ))}
      </div>
      <div className="stack">
        {list.map((e) => (
          <Link key={e.id} to={`/library/${e.id}`} className="card">
            <p className="kicker">
              {e.pattern} · {e.level}
            </p>
            <h3 className="serif" style={{ fontSize: 22, margin: '8px 0' }}>
              {e.name}
            </h3>
            <p className="tiny muted">{e.primary.join(' · ')}</p>
            <p className="tiny" style={{ marginTop: 10 }}>
              {formatWork(e)}
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}

export function ExerciseDetail() {
  const { id } = useParams()
  const e = EXERCISE_MAP[id]
  if (!e) return <p className="page">Unknown lift.</p>
  return (
    <div className="page">
      <Link to="/library" className="row muted tiny" style={{ marginBottom: 16, fontWeight: 700 }}>
        <Icon name="back" size={16} /> Library
      </Link>
      <p className="kicker">
        {e.category} · {e.pattern}
      </p>
      <h2 className="display">{e.name}</h2>
      <div className="grid grid-2" style={{ marginTop: 22 }}>
        <section className="card forest">
          <p className="kicker">
            Standard pose
          </p>
          <p style={{ marginTop: 10, fontSize: 16, lineHeight: 1.45 }}>{e.standardPose}</p>
        </section>
        <section className="card">
          <p className="kicker">Phases</p>
          <div className="lab-filter-wrap" style={{ marginTop: 12, marginBottom: 0 }}>
            {e.phases.map((p) => (
              <span key={p} className="lab-tag lab-filter lab-phase">
                <span className="lab-tag-ico">
                  <Icon name="clock" size={13} />
                </span>
                <span className="lab-tag-copy">
                  <b>{p}</b>
                </span>
              </span>
            ))}
          </div>
          <p className="kicker" style={{ marginTop: 18 }}>
            Cues
          </p>
          <ul style={{ marginTop: 8, paddingLeft: 18, lineHeight: 1.7 }}>
            {e.cues.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
        <section className="card">
          <p className="kicker">Prime movers</p>
          <p style={{ marginTop: 8 }}>{e.primary.join(', ')}</p>
          <p className="kicker" style={{ marginTop: 16 }}>
            Synergists
          </p>
          <p style={{ marginTop: 8 }}>{e.secondary.join(', ')}</p>
        </section>
        <section className="card">
          <p className="kicker">Substitutions</p>
          <div className="stack" style={{ marginTop: 10 }}>
            {e.alternatives.map((a) => (
              <Link key={a} to={`/library/${a}`} className="between">
                <span>{EXERCISE_MAP[a]?.name || a}</span>
                <Icon name="chevron" size={16} />
              </Link>
            ))}
          </div>
          <Link to={`/lab?ex=${e.id}`} className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
            Analyze this lift
          </Link>
        </section>
      </div>
    </div>
  )
}
