import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { Icon } from '../lib/icons'
import { assistantMessages, streamCoach } from '../lib/deepseek'
import { trainingSnapshot } from '../lib/statsAdvice'

function compactTrainingData(state) {
  const snap = trainingSnapshot(state)
  const recentLogs = (state.logs || []).slice(-12).map((log) => ({
    at: log.at,
    exercise: log.name || log.exerciseId,
    sets: (log.sets || []).map(({ weight, reps, rpe }) => ({ weight, reps, rpe })),
  }))
  return {
    athlete: {
      goal: state.profile?.goal,
      experience: state.profile?.experience,
      ageBand: state.profile?.ageBand,
      equipment: state.profile?.equipment,
      trainingDays: state.profile?.days,
      units: state.settings?.units || 'kg',
    },
    currentPlan: (state.plan?.sessions || []).map((session) => ({
      day: session.weekday,
      name: session.name,
      focus: session.focus,
      exercises: session.exercises?.map((exercise) => exercise.name),
    })),
    recentLogs,
    summary: {
      setsThisWeek: snap.sets,
      minutesThisWeek: snap.minutes,
      averageEffort: snap.avgRpe,
      volumeChangePercent: snap.volDelta,
      latestFormScore: snap.formScore,
    },
    latestFormReport: state.lastReport
      ? {
          exerciseId: state.lastReport.exerciseId,
          score: state.lastReport.score,
          grade: state.lastReport.grade,
          faults: state.lastReport.faults,
          injuryRisk: state.lastReport.injuryRisk,
          cues: state.lastReport.cues,
        }
      : null,
  }
}

const STARTERS = [
  'Plan my next workout from my training history',
  'Review my recent volume and recovery',
  'What should I improve from my latest form score?',
]

export default function AiAssistant({ open, onClose }) {
  const { state } = useApp()
  const [question, setQuestion] = useState('')
  const [includeData, setIncludeData] = useState(true)
  const [thread, setThread] = useState([])
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')
  const threadRef = useRef(null)
  const context = useMemo(() => compactTrainingData(state), [state])
  const recordCount = (state.logs || []).length

  useEffect(() => {
    if (!open) return
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: 'smooth' })
  }, [open, thread])

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open, onClose])

  const send = async (text = question) => {
    const clean = text.trim()
    if (!clean || asking) return
    setQuestion('')
    setError('')
    setAsking(true)
    setThread((items) => [...items, { q: clean, a: '' }])
    try {
      const answer = await streamCoach({
        messages: assistantMessages({
          question: clean,
          history: thread,
          trainingData: includeData ? context : null,
        }),
        onDelta: (_part, full) => {
          setThread((items) => {
            const next = items.slice()
            next[next.length - 1] = { q: clean, a: full }
            return next
          })
        },
      })
      setThread((items) => {
        const next = items.slice()
        next[next.length - 1] = { q: clean, a: answer }
        return next
      })
    } catch {
      setError('AI is unavailable. Check the API configuration and try again.')
      setThread((items) => items.slice(0, -1))
    } finally {
      setAsking(false)
    }
  }

  if (!open) return null

  return (
    <div className="ai-drawer-layer" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="ai-drawer" role="dialog" aria-modal="true" aria-labelledby="ai-assistant-title">
        <header className="ai-drawer-head">
          <div className="ai-drawer-mark"><Icon name="spark" size={19} /></div>
          <div>
            <span>FORMA AI</span>
            <h2 id="ai-assistant-title">Training assistant</h2>
          </div>
          <button type="button" className="ai-close" onClick={onClose} aria-label="Close AI assistant">×</button>
        </header>

        <button
          type="button"
          className={`ai-data-toggle ${includeData ? 'is-on' : ''}`}
          aria-pressed={includeData}
          onClick={() => setIncludeData((value) => !value)}
        >
          <span className="ai-data-icon"><Icon name="dumbbell" size={17} /></span>
          <span>
            <b>{includeData ? 'Training data attached' : 'Training data not attached'}</b>
            <small>{recordCount ? `${recordCount} workout records · plan · form scores` : 'Training plan and form scores'}</small>
          </span>
          <i aria-hidden="true" />
        </button>

        <div className="ai-drawer-thread" ref={threadRef}>
          {thread.length === 0 ? (
            <div className="ai-welcome">
              <p>Ask a training question, or let AI use your saved data for a more personal answer.</p>
              <div className="ai-starters">
                {STARTERS.map((starter) => (
                  <button key={starter} type="button" onClick={() => send(starter)}>{starter}</button>
                ))}
              </div>
            </div>
          ) : thread.map((item, index) => (
            <div className="ai-turn" key={`${item.q}-${index}`}>
              <p className="ai-user-message">{item.q}</p>
              <div className="ai-answer">
                <span>FORMA AI</span>
                <p>{item.a || 'Analyzing…'}</p>
              </div>
            </div>
          ))}
          {error && <p className="ai-drawer-error">{error}</p>}
        </div>

        <form className="ai-drawer-composer" onSubmit={(event) => { event.preventDefault(); send() }}>
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about your training data…"
            disabled={asking}
            aria-label="Ask FORMA AI"
          />
          <button type="submit" disabled={asking || !question.trim()} aria-label="Send message">
            <Icon name="send" size={17} />
          </button>
        </form>
      </aside>
    </div>
  )
}
