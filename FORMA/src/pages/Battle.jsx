import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EXERCISES, EXERCISE_MAP } from '../data/exercises'
import { ATHLETES } from '../data/community'
import { detectVideo, getPoseLandmarker, landmarksFrom, reportFrom } from '../lib/pose'
import { drawPose } from '../components/Draw'
import { Icon, patternIcon } from '../lib/icons'
import { useApp } from '../context/AppContext'
import { openLocalCamera, playCamera } from '../lib/camera'

const CHANNEL = 'forma-arena'
const BOUT = 60

function cameraMessage(error) {
  if (error?.message && error?.name === 'SecurityError' && !/permission/i.test(error.message)) return error.message
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
    return 'Allow camera access for this site, then try again. On a phone, use Safari or Chrome.'
  }
  if (error?.name === 'NotFoundError' || error?.name === 'OverconstrainedError') {
    return 'No camera was found on this phone or computer.'
  }
  if (error?.name === 'NotReadableError') return 'The camera is busy in another app. Close that app, then try again.'
  return 'The camera on this device could not start. Check permission, then try again.'
}

function initials(name = '') {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function formatClock(s) {
  return `0:${String(Math.max(0, s)).padStart(2, '0')}`
}

export default function Battle() {
  const { addBattle } = useApp()
  const nav = useNavigate()
  const [exerciseId, setExerciseId] = useState('back-squat')
  const [oppId, setOppId] = useState(ATHLETES[2].id)
  const [you, setYou] = useState(0)
  const [them, setThem] = useState(ATHLETES[2].score - 8)
  const [peer, setPeer] = useState(false)
  const [live, setLive] = useState(false)
  const [arming, setArming] = useState(false)
  const [clock, setClock] = useState(BOUT)
  const [error, setError] = useState('')
  const [report, setReport] = useState(null)
  const [result, setResult] = useState(null)
  const [peak, setPeak] = useState(0)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const raf = useRef(0)
  const streamRef = useRef(null)
  const samples = useRef([])
  const channel = useRef(null)
  const finished = useRef(false)
  const liveRef = useRef(false)
  const exerciseRef = useRef(null)
  const exercise = EXERCISE_MAP[exerciseId]
  exerciseRef.current = exercise
  const opponent = ATHLETES.find((a) => a.id === oppId) || ATHLETES[2]
  const themName = peer ? 'Live peer' : opponent.name

  useEffect(() => {
    getPoseLandmarker().catch(() => setError('Pose model failed to load.'))
    channel.current = new BroadcastChannel(CHANNEL)
    channel.current.onmessage = (ev) => {
      if (ev.data?.type === 'score') {
        setPeer(true)
        setThem(ev.data.score)
      }
    }
    return () => {
      channel.current?.close()
      stop()
    }
  }, [])

  useEffect(() => {
    if (!live) return
    const id = setInterval(() => {
      setClock((c) => {
        if (c <= 1) {
          queueMicrotask(() => finish())
          return 0
        }
        return c - 1
      })
      if (!peer) {
        setThem((t) => Math.max(62, Math.min(96, t + (Math.random() * 6 - 2.6))))
      }
    }, 1000)
    return () => clearInterval(id)
  }, [live, peer])

  const start = async () => {
    if (arming) return
    try {
      setError('')
      setArming(true)
      const stream = await openLocalCamera()
      streamRef.current = stream
      await playCamera(videoRef.current, stream)
      samples.current = []
      finished.current = false
      liveRef.current = true
      setResult(null)
      setReport(null)
      setPeak(0)
      setClock(BOUT)
      setYou(0)
      setThem(peer ? them : opponent.score - 8)
      setLive(true)
      loop()
    } catch (cameraError) {
      setError(cameraMessage(cameraError))
    } finally {
      setArming(false)
    }
  }

  const stop = () => {
    liveRef.current = false
    setLive(false)
    cancelAnimationFrame(raf.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
  }

  const loop = async () => {
    if (!liveRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    if (video && canvas && video.readyState >= 2) {
      try {
        const pose = await detectVideo(video, performance.now())
        const next = reportFrom(pose, exerciseRef.current)
        if (canvas.width !== video.videoWidth) {
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
        }
        if (next) {
          setYou(next.score)
          setPeak((p) => Math.max(p, next.score))
          setReport(next)
          samples.current.push(next.score)
          channel.current?.postMessage({ type: 'score', score: next.score })
          drawPose(canvas.getContext('2d'), landmarksFrom(pose), canvas.width, canvas.height, next.faults)
        }
      } catch {
        /* ignore frame errors */
      }
    }
    if (liveRef.current) raf.current = requestAnimationFrame(loop)
  }

  const finish = () => {
    if (finished.current) return
    finished.current = true
    stop()
    const avg = samples.current.length
      ? Math.round(samples.current.reduce((a, b) => a + b, 0) / samples.current.length)
      : you
    const opp = Math.round(them)
    const won = avg >= opp
    addBattle({
      at: Date.now(),
      opponent: themName,
      score: avg,
      result: won ? 'won a form duel' : 'lost a form duel',
    })
    setResult({ avg, opp, won, name: themName })
  }

  const leave = () => {
    stop()
    nav('/arena')
  }

  const rematch = () => {
    setResult(null)
    setYou(0)
    setReport(null)
    setClock(BOUT)
  }

  const lead = you >= them
  const split = Math.min(100, (you / Math.max(you + them, 1)) * 100)
  const faults = (report?.faults || []).slice(0, 2)

  return (
    <div className="page studio-page">
      <header className="studio-bar">
        <button className="btn btn-ghost btn-sm studio-leave" type="button" onClick={leave}>
          <Icon name="back" size={16} /> Leave
        </button>
        <span className={`studio-live-tag ${live ? 'on' : ''}`}>
          <i className="live-dot" />
          {live ? `Live · ${formatClock(clock)}` : result ? 'Bout closed' : 'Standby'}
        </span>
        {live ? (
          <button className="btn btn-ink btn-sm studio-call" type="button" onClick={finish}>
            Call it
          </button>
        ) : (
          <span className="studio-bar-spacer" />
        )}
      </header>

      {!live && !result && (
        <section className="studio-lobby">
          <p className="kicker">Live studio</p>
          <h2 className="display">You vs you.</h2>
          <p className="sub" style={{ marginTop: 10 }}>
            60 seconds. MediaPipe grades the skeleton. A second tab can join as the other rail.
          </p>

          <div className="studio-scoreboard idle">
            <div className="studio-rail you">
              <span className="studio-avatar">YOU</span>
              <b>—</b>
              <em>Your form</em>
            </div>
            <span className="studio-vs">VS</span>
            <div className="studio-rail them">
              <span className="studio-avatar">{initials(opponent.name)}</span>
              <b>{opponent.score}</b>
              <em>{opponent.city}</em>
            </div>
          </div>

          <p className="kicker" style={{ marginTop: 18 }}>Pick a rail</p>
          <div className="studio-opps">
            {ATHLETES.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`studio-opp ${oppId === a.id ? 'on' : ''}`}
                onClick={() => {
                  setOppId(a.id)
                  setThem(a.score - 8)
                }}
              >
                <b>{a.name}</b>
                <em>{a.city} · {a.focus}</em>
                <span>{a.score}</span>
              </button>
            ))}
          </div>

          <p className="kicker" style={{ marginTop: 16 }}>Lift</p>
          <div className="lab-ex-row" style={{ margin: '8px 0 0' }}>
            {EXERCISES.slice(0, 10).map((ex) => (
              <button
                key={ex.id}
                type="button"
                className={`lab-tag lab-ex ${exerciseId === ex.id ? 'on' : ''}`}
                onClick={() => setExerciseId(ex.id)}
              >
                <span className="lab-tag-ico">
                  <Icon name={patternIcon(ex.pattern)} size={15} />
                </span>
                <span className="lab-tag-copy">
                  <b>{ex.name}</b>
                  <em>{ex.pattern}</em>
                </span>
              </button>
            ))}
          </div>

          <div className="studio-rules">
            <article>
              <b>01</b>
              <p>Depth, brace, tracking. Load does not score.</p>
            </article>
            <article>
              <b>02</b>
              <p>Open a second tab to duel a live peer.</p>
            </article>
            <article>
              <b>03</b>
              <p>Solo? A ranked athlete holds the other rail.</p>
            </article>
          </div>

          {error && <p className="tiny studio-err">{error}</p>}
          <button className="btn btn-coral btn-block" type="button" onClick={start} disabled={arming}>
            <Icon name="play" size={16} /> {arming ? 'Opening camera…' : `Go live · ${exercise.name}`}
          </button>
        </section>
      )}

      <div className={`studio-booth ${live || result ? 'show' : ''}`}>
        <div className="battle">
          <article className={`stage studio-stage ${report ? 'has-pose' : 'awaiting-pose'}`}>
            <video ref={videoRef} autoPlay playsInline muted style={{ transform: 'scaleX(-1)' }} />
            <canvas ref={canvasRef} style={{ transform: 'scaleX(-1)' }} />
            {!report && (
              <div className="studio-camera-wait">
                <span><Icon name="camera" size={21} /></span>
                <b>{live ? 'Waiting for athlete' : 'Camera paused'}</b>
                <p>{live ? 'Step back until your full body is visible.' : 'Start a rematch to open the camera.'}</p>
                {live && <small>Use this phone or computer camera. Step fully into frame.</small>}
              </div>
            )}
            <div className="stage-ui">
              <div className="between">
                <span className="tag">You · {exercise.name}</span>
                <span className="tag live">
                  <span className="live-dot" /> {formatClock(clock)}
                </span>
              </div>
              <div className="between" style={{ alignItems: 'flex-end' }}>
                <div className="score-orb">
                  <div>
                    <b>{Math.round(you) || '—'}</b>
                    <span>{report?.grade || 'form'}</span>
                  </div>
                </div>
                <p className="tiny stage-readout">
                  {report
                    ? [report.phase, report.motion].filter(Boolean).join(' · ')
                    : live
                      ? 'Stand in frame'
                      : 'Camera idle'}
                </p>
              </div>
            </div>
          </article>

          <article className="stage pip studio-pip">
            <div className="studio-pip-bg" />
            <div className="stage-ui">
              <div className="between">
                <span className="tag">{themName}</span>
                <span className="tiny studio-pip-meta">
                  {peer ? 'BroadcastChannel' : `${opponent.city} · ranked`}
                </span>
              </div>
              <div className="studio-pip-score">
                <b>{Math.round(them)}</b>
                <em>{peer ? 'Live rail' : opponent.focus}</em>
              </div>
            </div>
          </article>
        </div>

        <section className="card studio-duel">
          <div className="between">
            <div>
              <p className="kicker">{report ? (lead ? 'Holding the standard' : 'They are cleaner') : 'Waiting for your first read'}</p>
              <h3 className="serif">{report ? Math.round(you) : '—'} — {Math.round(them)}</h3>
            </div>
            <span className={`studio-lead ${!report ? 'waiting' : lead ? 'up' : 'down'}`}>
              {!report ? 'Waiting' : lead ? 'Lead' : 'Trail'}
            </span>
          </div>
          <div className="studio-split">
            <i style={{ width: `${split}%` }} />
          </div>
          <div className="studio-stats">
            <div>
              <b>{peak || '—'}</b>
              <span>Peak</span>
            </div>
            <div>
              <b>{samples.current.length || '—'}</b>
              <span>Reads</span>
            </div>
            <div>
              <b>{formatClock(clock)}</b>
              <span>Left</span>
            </div>
          </div>
        </section>

        {faults.length ? (
          <section className="card studio-notes">
            <p className="kicker">Judge notes</p>
            {faults.map((f) => (
              <div key={f.title} className="studio-note">
                <b>{f.title}</b>
                <p className="tiny">{f.issue || f.fix}</p>
              </div>
            ))}
          </section>
        ) : null}
      </div>

      {result && (
        <section className={`card studio-result ${result.won ? 'win' : 'loss'}`}>
          <p className="kicker">{result.won ? 'Bout won' : 'Bout lost'}</p>
          <h3 className="serif">{result.won ? 'You held the skeleton.' : 'They were cleaner.'}</h3>
          <p className="tiny muted" style={{ margin: '8px 0 14px' }}>
            Average {result.avg} vs {result.name} {result.opp}. Logged to the room.
          </p>
          <div className="studio-result-row">
            <button className="btn btn-coral" type="button" onClick={rematch}>
              Rematch
            </button>
            <button className="btn btn-ghost" type="button" onClick={leave}>
              Back to Arena
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
