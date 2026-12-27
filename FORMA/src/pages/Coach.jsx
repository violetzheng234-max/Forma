import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { EXERCISE_MAP } from '../data/exercises'
import { buildAiReport } from '../lib/aiCoach'
import { askMessages, reportMessages, streamCoach } from '../lib/deepseek'
import { suggestOverload } from '../lib/overload'
import { Icon } from '../lib/icons'

export default function Coach() {
  const { state, saveAi } = useApp()
  const exercise = EXERCISE_MAP[state.lastReport?.exerciseId] || EXERCISE_MAP['back-squat']
  const report = state.lastReport
  const suggestion = suggestOverload(state.logs, exercise?.id)
  const local = useMemo(
    () => (report ? buildAiReport({ report, exercise, profile: state.profile, suggestion }) : null),
    [report, exercise, state.profile, suggestion]
  )
  const [shown, setShown] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [asking, setAsking] = useState(false)
  const [thread, setThread] = useState([])
  const threadRef = useRef(null)

  useEffect(() => {
    const el = threadRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [thread, shown])

  useEffect(() => {
    if (!report) return
    let stop = false
    setShown('')
    setError('')
    setStatus('live')
    streamCoach({
      messages: reportMessages({ report, exercise, profile: state.profile, suggestion }),
      onDelta: (_piece, full) => {
        if (!stop) setShown(full)
      },
    })
      .then((full) => {
        if (stop) return
        setStatus('ready')
        saveAi({ ...(local || {}), at: Date.now(), exerciseId: exercise.id, live: full, source: 'deepseek' })
      })
      .catch((err) => {
        if (stop) return
        setStatus('local')
        setError('AI unavailable — showing on-device read.')
        const fallback = local?.sections?.map((s) => `${s.title}. ${s.body}`).join('\n\n') || ''
        setShown(fallback)
        saveAi(local)
        console.warn(err)
      })
    return () => {
      stop = true
    }
  }, [report?.timestamp, exercise?.id])

  const ask = async () => {
    const question = q.trim()
    if (!question || asking) return
    setQ('')
    setAsking(true)
    const entry = { q: question, a: '' }
    setThread((t) => [...t, entry])
    try {
      const answer = await streamCoach({
        messages: askMessages({ question, report, exercise, history: thread }),
        onDelta: (_piece, full) => {
          setThread((t) => {
            const next = t.slice()
            next[next.length - 1] = { q: question, a: full }
            return next
          })
        },
      })
      setThread((t) => {
        const next = t.slice()
        next[next.length - 1] = { q: question, a: answer }
        return next
      })
    } catch {
      const { coachReply } = await import('../lib/aiCoach')
      const fallback = coachReply(question, report, exercise)
      setThread((t) => {
        const next = t.slice()
        next[next.length - 1] = { q: question, a: fallback }
        return next
      })
    } finally {
      setAsking(false)
    }
  }

  if (!report) {
    return (
      <div className="page">
        <p className="kicker">FORMA Intelligence</p>
        <h2 className="display">No capture yet.</h2>
        <p className="sub" style={{ margin: '12px 0 20px' }}>
          Run Form Lab first. AI reads the skeleton, not a generic pep talk.
        </p>
        <Link to="/lab" className="btn btn-primary btn-block">
          Open Form Lab
        </Link>
      </div>
    )
  }

  return (
    <div className="page coach-page">
      <header className="coach-head">
        <p className="kicker">FORMA Intelligence</p>
        <h2 className="display">{exercise.name}</h2>
      </header>
      {error && (
        <p className="tiny coach-error">
          {error}
        </p>
      )}

      <div className="coach-thread" ref={threadRef}>
        <article className="coach-msg">
          <span className="coach-msg-label">Coach</span>
          <p className="coach-msg-body">
            {shown || (status === 'live' ? 'Reading the capture…' : '')}
            {status === 'live' && <span className="coach-caret">▍</span>}
          </p>
        </article>

        {(local?.drills || []).length > 0 && (
          <div className="coach-hints">
            {(local.drills || []).slice(0, 3).map((d) => (
              <span key={d} className="coach-hint">{d}</span>
            ))}
          </div>
        )}

        {thread.map((t, i) => {
          const waiting = asking && i === thread.length - 1 && !t.a
          return (
            <div key={i} className="chat-turn">
              <div className="chat-row you">
                <div className="chat-bubble you">{t.q}</div>
              </div>
              {(t.a || waiting) && (
                <article className="coach-msg">
                  <span className="coach-msg-label">Coach</span>
                  <p className="coach-msg-body">{t.a || 'Reading…'}</p>
                </article>
              )}
            </div>
          )
        })}
      </div>

      <form
        className="coach-composer"
        onSubmit={(e) => {
          e.preventDefault()
          ask()
        }}
      >
        <input
          placeholder="Ask about pain, load, or a quiet muscle…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          disabled={asking}
        />
        <button type="submit" className="chat-send" disabled={asking || !q.trim()} aria-label="Send">
          <Icon name="send" size={16} />
        </button>
      </form>
    </div>
  )
}
