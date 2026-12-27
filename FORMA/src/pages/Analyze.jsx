import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { EXERCISES, EXERCISE_MAP } from '../data/exercises'
import { detectImage, detectVideo, detectVideoFile, getPoseLandmarker, lastSmoothedLandmarks, landmarksFrom, reportFrom } from '../lib/pose'
import { drawPose } from '../components/Draw'
import { useApp } from '../context/AppContext'
import { Icon, patternIcon } from '../lib/icons'
import { listCameras, openLocalCamera, playCamera } from '../lib/camera'

const MODES = [
  { id: 'live', label: 'Live', icon: 'camera' },
  { id: 'photo', label: 'Photo', icon: 'image' },
  { id: 'video', label: 'Video', icon: 'video' },
]

const FAULT_SLOTS = 3
const MUSCLE_SLOTS = 4

function cameraErrorMessage(error) {
  if (error?.message && error?.name === 'SecurityError' && !/permission/i.test(error.message)) return error.message
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
    return 'Allow camera access for this site, then try again. On a phone, use Safari or Chrome.'
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError' || error?.name === 'OverconstrainedError') {
    return 'No camera was found on this phone or computer. Use a photo or video instead.'
  }
  if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
    return 'The camera is busy in another app. Close that app, then try again.'
  }
  return 'The camera on this device could not start. Check permission, or upload a photo or video.'
}

function padSlots(items, count) {
  const next = (items || []).slice(0, count)
  while (next.length < count) next.push(null)
  return next
}

function demoReportFor(exercise) {
  const pattern = exercise?.pattern || ''
  let faults
  if (/Squat|Lunge/i.test(pattern)) {
    faults = [
      { title: 'Depth consistency', issue: 'The final two reps finish slightly above target depth.', score: 82, severity: 'medium' },
      { title: 'Knee tracking', issue: 'Right knee drifts inward as the athlete leaves the bottom.', score: 78, severity: 'medium' },
    ]
  } else if (/Hinge|Bridge/i.test(pattern)) {
    faults = [
      { title: 'Spinal position', issue: 'The lower back softens near the deepest hinge position.', score: 81, severity: 'medium' },
      { title: 'Hip lockout', issue: 'Finish with the hips instead of leaning the torso back.', score: 84, severity: 'low' },
    ]
  } else if (/Press/i.test(pattern)) {
    faults = [
      { title: 'Press path', issue: 'The load travels forward during the middle third of the rep.', score: 80, severity: 'medium' },
      { title: 'Rib position', issue: 'Keep the ribs stacked as the arms approach lockout.', score: 85, severity: 'low' },
    ]
  } else if (/Pull|Rotation/i.test(pattern)) {
    faults = [
      { title: 'Shoulder position', issue: 'The working shoulder rises during the final repetitions.', score: 81, severity: 'medium' },
      { title: 'Torso control', issue: 'Reduce rotation and finish the pull with the upper back.', score: 84, severity: 'low' },
    ]
  } else {
    faults = [
      { title: 'Position control', issue: 'Hold the target position before starting the next repetition.', score: 83, severity: 'medium' },
      { title: 'Tempo', issue: 'Use a slower return to keep tension through the full range.', score: 86, severity: 'low' },
    ]
  }
  return {
    score: 84,
    grade: 'B+',
    phase: 'Example read',
    faults,
    muscles: (exercise?.primary || []).slice(0, 3).map((name, index) => ({
      name,
      estimated: [78, 64, 71][index] || 68,
      expected: 80,
      status: index === 1 ? 'underactive' : 'on-target',
    })),
    injuryRisk: [{ risk: 'Low', region: 'Movement pattern', note: 'No elevated tissue risk in this example. Capture a real set for an athlete-specific read.' }],
  }
}

export default function Analyze() {
  const { saveReport } = useApp()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const [exerciseId, setExerciseId] = useState(params.get('ex') || 'back-squat')
  const [mode, setMode] = useState('live')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [report, setReport] = useState(null)
  const [running, setRunning] = useState(false)
  const [arming, setArming] = useState(false)
  const [progress, setProgress] = useState(0)
  const [cameraDevices, setCameraDevices] = useState([])
  const [selectedCameraId, setSelectedCameraId] = useState('')
  const [cameraNotice, setCameraNotice] = useState('')
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const imgRef = useRef(null)
  const fileVideoRef = useRef(null)
  const raf = useRef(0)
  const streamRef = useRef(null)
  const exercise = EXERCISE_MAP[exerciseId] || EXERCISES[0]
  const exerciseRef = useRef(exercise)
  const displayReport = report || demoReportFor(exercise)
  const showingDemo = !report
  const liveRef = useRef(false)
  const lastUi = useRef(0)
  const busyRef = useRef(false)
  const scoreRef = useRef(null)
  const motionRef = useRef('')
  const pendingMotion = useRef('')
  const exerciseRailRef = useRef(null)
  const railDragRef = useRef({ active: false, moved: false, startX: 0, scrollLeft: 0 })
  exerciseRef.current = exercise

  useEffect(() => {
    getPoseLandmarker()
      .then(() => setReady(true))
      .catch(() => setError('MediaPipe failed to load. Check the network and reload.'))

    const refreshCameras = async () => {
      try {
        setCameraDevices(await listCameras())
      } catch {
        /* Camera choices remain hidden when device discovery is unavailable. */
      }
    }
    refreshCameras()
    navigator.mediaDevices?.addEventListener?.('devicechange', refreshCameras)
    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', refreshCameras)
      stopCamera()
    }
  }, [])

  useEffect(() => {
    if (mode !== 'live') stopCamera()
    return () => cancelAnimationFrame(raf.current)
  }, [mode])

  const startCamera = async (deviceId = selectedCameraId, force = false) => {
    if (arming || (running && !force)) return
    try {
      setError('')
      setCameraNotice('')
      setArming(true)
      stopCamera()
      const stream = await openLocalCamera(deviceId)
      streamRef.current = stream
      await playCamera(videoRef.current, stream)
      const activeTrack = stream.getVideoTracks()[0]
      const activeId = activeTrack?.getSettings?.().deviceId || deviceId
      if (activeId) setSelectedCameraId(activeId)
      const devices = await listCameras()
      setCameraDevices(devices)
      const activeDevice = devices.find((item) => item.deviceId === activeId)
      const activeLabel = activeDevice?.label || activeTrack?.label || ''
      if (/todesk/i.test(activeLabel)) {
        setCameraNotice('ToDesk camera selected. Turn on Camera Mapping in the ToDesk toolbar, or choose another source.')
      } else {
        setCameraNotice(activeLabel ? `Connected to ${activeLabel}.` : 'Camera connected.')
      }
      liveRef.current = true
      setRunning(true)
      busyRef.current = false
      raf.current = requestAnimationFrame(loop)
    } catch (cameraError) {
      setError(cameraErrorMessage(cameraError))
    } finally {
      setArming(false)
    }
  }

  const stopCamera = () => {
    liveRef.current = false
    setRunning(false)
    busyRef.current = false
    scoreRef.current = null
    cancelAnimationFrame(raf.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  const loop = () => {
    if (!liveRef.current) return
    raf.current = requestAnimationFrame(loop)
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2 || busyRef.current) return
    busyRef.current = true
    tick(video, canvas).finally(() => {
      busyRef.current = false
    })
  }

  const tick = async (video, canvas) => {
    try {
      const result = await detectVideo(video, performance.now())
      const ctx = canvas.getContext('2d')
      const w = video.videoWidth
      const h = video.videoHeight
      if (w > 16 && h > 16 && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w
        canvas.height = h
      }
      const next = reportFrom(result, exerciseRef.current)
      const lm = lastSmoothedLandmarks()
      if (next && lm && canvas.width > 16) {
        drawPose(ctx, lm, canvas.width, canvas.height, next.faults)
        const now = performance.now()
        if (now - lastUi.current > 360) {
          lastUi.current = now
          const prevScore = scoreRef.current
          const score = prevScore == null ? next.score : Math.round(prevScore * 0.72 + next.score * 0.28)
          scoreRef.current = score
          if (next.motion === motionRef.current) pendingMotion.current = ''
          else if (pendingMotion.current === next.motion) motionRef.current = next.motion
          else pendingMotion.current = next.motion
          setReport({ ...next, score, motion: motionRef.current || next.motion })
        }
      }
    } catch {
      /* keep looping */
    }
  }

  const onImage = async (file) => {
    stopCamera()
    setMode('photo')
    const url = URL.createObjectURL(file)
    const img = imgRef.current
    img.src = url
    await img.decode()
    try {
      const result = await detectImage(img)
      const canvas = canvasRef.current
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const next = reportFrom(result, exercise)
      setReport(next)
      drawPose(canvas.getContext('2d'), landmarksFrom(result), canvas.width, canvas.height, next?.faults)
    } catch {
      setError('Could not read a body in that still.')
    }
  }

  const onVideo = async (file) => {
    stopCamera()
    setMode('video')
    setProgress(0)
    const url = URL.createObjectURL(file)
    const v = fileVideoRef.current
    v.src = url
    await new Promise((res) => {
      v.onloadedmetadata = res
    })
    const packed = await detectVideoFile(v, exercise, setProgress)
    if (!packed) {
      setError('No pose found in that clip.')
      return
    }
    const next = { ...packed.worst.report, score: packed.averageScore }
    next.grade = next.score >= 84 ? 'A-' : next.score >= 70 ? 'B' : 'C'
    setReport(next)
    const canvas = canvasRef.current
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    drawPose(canvas.getContext('2d'), packed.worst.landmarks, canvas.width, canvas.height, next.faults)
  }

  const sendToCoach = () => {
    if (!report) return
    saveReport({ ...report, exerciseId: exercise.id })
    nav('/coach')
  }

  return (
    <div className="page lab-page">
      <header className="page-head">
        <div>
          <p className="kicker">AI form analysis</p>
          <h2 className="display">Check your form.</h2>
          <p className="lab-intro">Choose a movement and capture one clean set.</p>
        </div>
      </header>
      <div className="lab-modes">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`lab-tag ${mode === m.id ? 'on' : ''}`}
            onClick={() => setMode(m.id)}
          >
            <span className="lab-tag-ico">
              <Icon name={m.icon} size={15} />
            </span>
            <span className="lab-tag-copy">
              <b>{m.label}</b>
            </span>
          </button>
        ))}
      </div>

      <div className="lab-ex-wrap">
        <div
          ref={exerciseRailRef}
          className="lab-ex-row"
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return
            const rail = exerciseRailRef.current
            if (!rail) return
            railDragRef.current = { active: true, moved: false, startX: event.clientX, scrollLeft: rail.scrollLeft }
            rail.setPointerCapture?.(event.pointerId)
          }}
          onPointerMove={(event) => {
            const drag = railDragRef.current
            const rail = exerciseRailRef.current
            if (!drag.active || !rail) return
            const distance = event.clientX - drag.startX
            if (Math.abs(distance) > 4) drag.moved = true
            rail.scrollLeft = drag.scrollLeft - distance
            if (drag.moved) event.preventDefault()
          }}
          onPointerUp={(event) => {
            const rail = exerciseRailRef.current
            railDragRef.current.active = false
            rail?.releasePointerCapture?.(event.pointerId)
            window.setTimeout(() => { railDragRef.current.moved = false }, 0)
          }}
          onPointerCancel={() => { railDragRef.current.active = false }}
          onClickCapture={(event) => {
            if (!railDragRef.current.moved) return
            event.preventDefault()
            event.stopPropagation()
          }}
        >
          {EXERCISES.map((ex) => (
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
        <button
          className="lab-ex-next"
          type="button"
          aria-label="Show more movements"
          onClick={() => exerciseRailRef.current?.scrollBy({ left: 164, behavior: 'smooth' })}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <div className="grid grid-2">
        <div>
          <div className={`stage mode-${mode} ${mode === 'live' && !running ? 'is-idle' : ''}`}>
            <video ref={videoRef} autoPlay playsInline muted style={{ display: mode === 'live' ? 'block' : 'none', transform: 'scaleX(-1)' }} />
            <img ref={imgRef} alt="" style={{ display: mode === 'photo' ? 'block' : 'none' }} />
            <video ref={fileVideoRef} playsInline muted style={{ display: mode === 'video' ? 'block' : 'none' }} />
            <canvas ref={canvasRef} style={{ transform: mode === 'live' ? 'scaleX(-1)' : 'none' }} />
            {!(mode === 'live' && !running) && (
            <div className="stage-ui">
              <div className="live-center">
                <span className="tag live">
                  <span className="live-dot" /> {running ? 'Live' : mode === 'live' ? 'Standby' : mode === 'photo' ? 'Photo' : 'Video'}
                </span>
                <span className="tag">{exercise.name}</span>
              </div>
              <div className="between" style={{ alignItems: 'flex-end' }}>
                <div className="score-orb">
                  <div>
                    <b>{report?.score ?? '—'}</b>
                    <span>{report?.grade || 'score'}</span>
                  </div>
                </div>
                <p className="tiny stage-readout">
                  {report
                    ? [report.phase, report.motion].filter(Boolean).join(' · ')
                    : running
                      ? 'Stand in frame'
                      : ready
                        ? mode === 'live' ? 'Tap to open the camera' : 'Choose a file below'
                        : 'Loading model…'}
                </p>
              </div>
            </div>
            )}
            {mode === 'live' && !running && (
              <div className="stage-arm">
                <img className="stage-idle-art" src="/lab-camera-v2.png" alt="" />
                <div className="stage-pose-guide" aria-hidden="true">
                  <svg viewBox="0 0 260 170" fill="none">
                    <path className="pose-bar" d="M25 47H235" />
                    <circle className="pose-weight" cx="31" cy="47" r="17" />
                    <circle className="pose-weight" cx="229" cy="47" r="17" />
                    <circle className="pose-head" cx="132" cy="31" r="12" />
                    <path d="M126 44L113 79L144 106" />
                    <path d="M121 54L86 65L55 48M131 52L166 64L204 47" />
                    <path d="M144 106L179 122L200 153M144 106L112 129L88 155" />
                    <circle cx="113" cy="79" r="3" />
                    <circle cx="144" cy="106" r="3" />
                    <circle cx="179" cy="122" r="3" />
                    <circle cx="112" cy="129" r="3" />
                    <circle cx="86" cy="65" r="3" />
                    <circle cx="166" cy="64" r="3" />
                  </svg>
                </div>
                <div className="stage-vignette" />
                <div className="stage-frame" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <div className="stage-arm-meta">
                  <span className="stage-arm-live">{showingDemo ? 'Demo preview' : 'Standby'}</span>
                  <span>{exercise.name}</span>
                </div>
                {showingDemo && <div className="stage-demo-score"><b>{displayReport.score}</b><span>example score</span></div>}
                <button className="stage-start" type="button" onClick={() => startCamera()} disabled={arming}>
                  <span className="stage-start-ring">
                    <span className="stage-start-ico">
                      <Icon name="play" size={26} />
                    </span>
                  </span>
                  <b>{arming ? 'Opening camera…' : 'Start form check'}</b>
                  <em>Live joint tracking and form feedback</em>
                </button>
              </div>
            )}
          </div>
          {mode === 'live' && (cameraDevices.length > 0 || running || error) && (
            <section className={`camera-tools ${error ? 'has-error' : ''}`} aria-live="polite">
              <div className="camera-tools-copy">
                <span className={`camera-status-dot ${running ? 'is-live' : ''}`} />
                <div>
                  <b>{error ? 'Camera unavailable' : running ? 'Camera connected' : 'Camera source'}</b>
                  <p>{error || cameraNotice || 'Choose the camera used for live analysis.'}</p>
                </div>
              </div>
              {cameraDevices.length > 0 && (
                <label className="camera-source">
                  <span>Source</span>
                  <select
                    value={selectedCameraId}
                    onChange={(event) => {
                      const nextId = event.target.value
                      setSelectedCameraId(nextId)
                      startCamera(nextId, true)
                    }}
                    disabled={arming}
                  >
                    <option value="">Automatic</option>
                    {cameraDevices.map((device, index) => (
                      <option key={device.deviceId || index} value={device.deviceId}>
                        {device.label || `Camera ${index + 1}`}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {error && (
                <div className="camera-recovery">
                  <button type="button" onClick={() => startCamera()} disabled={arming}>Try again</button>
                  <button type="button" onClick={() => setMode('photo')}>Use photo</button>
                  <button type="button" onClick={() => setMode('video')}>Use video</button>
                </div>
              )}
            </section>
          )}
          {mode !== 'live' && (
            <label className="btn btn-ink btn-block" style={{ marginTop: 12 }}>
              <Icon name={mode === 'photo' ? 'image' : 'video'} size={16} />
              {mode === 'photo' ? 'Upload a still' : 'Upload a clip'}
              <input
                type="file"
                accept={mode === 'photo' ? 'image/*' : 'video/*'}
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) (mode === 'photo' ? onImage : onVideo)(f)
                }}
              />
            </label>
          )}
          {mode === 'video' && progress > 0 && progress < 1 && (
            <div className="meter" style={{ marginTop: 10 }}>
              <i style={{ width: `${progress * 100}%` }} />
            </div>
          )}
        </div>

        <div className="stack">
          {showingDemo && (
            <section className="lab-demo-summary">
              <strong>{displayReport.score}</strong>
              <div><b>Example analysis</b><p>Capture or upload a set to replace this preview with your results.</p></div>
            </section>
          )}
          <section className="card forest">
            <p className="kicker">Standard pose</p>
            <p style={{ marginTop: 8, lineHeight: 1.5 }}>{exercise.standardPose}</p>
          </section>
          <section className={`card fault-card ${showingDemo ? 'demo-result-card' : ''}`}>
            <div className="between">
              <p className="kicker">Faults</p>
              <span className="tiny muted">{displayReport.phase}</span>
            </div>
            <div className="stack fault-list">
              {padSlots(displayReport.faults, FAULT_SLOTS).map((f, i) => (
                <article key={f?.title || `idle-${i}`} className={`fault ${f?.severity || 'idle'}`}>
                  <i className="dot" />
                  <div>
                    <b>{f ? f.title : i === 0 ? 'Waiting' : '\u00a0'}</b>
                    <p className="tiny muted">
                      {f ? f.issue : i === 0 ? 'A body in frame will fill these slots.' : '\u00a0'}
                    </p>
                  </div>
                  <b>{f ? f.score : i === 0 ? '—' : '\u00a0'}</b>
                </article>
              ))}
            </div>
          </section>
          <section className={`card muscle-card ${showingDemo ? 'demo-result-card' : ''}`}>
            <p className="kicker">Muscle intent vs output</p>
            <div className="stack muscle-list">
              {padSlots(
                displayReport.muscles,
                MUSCLE_SLOTS
              ).map((m, i) => (
                <div className={`muscle ${m ? '' : 'idle'}`} key={m?.name || `idle-${i}`}>
                  <div>
                    <b>{m?.name || '—'}</b>
                    <div className={`meter ${m?.status === 'underactive' ? 'warn' : 'ok'}`}>
                      <i style={{ width: `${m?.estimated || 8}%` }} />
                    </div>
                  </div>
                  <span className="tiny">{m?.status || '—'}</span>
                </div>
              ))}
            </div>
          </section>
          <section className={`card ink tissue-card ${showingDemo ? 'demo-result-card' : ''}`}>
            <p className="kicker">Tissue guard</p>
            <div className="tissue-body">
              {(displayReport.injuryRisk || []).length ? (
                displayReport.injuryRisk.slice(0, 2).map((r) => (
                  <p key={r.region}>
                    <b>{r.risk} · {r.region}.</b> {r.note}
                  </p>
                ))
              ) : (
                <p>No elevated risk on this sample. Keep filming as fatigue rises — that is when substitutions appear.</p>
              )}
            </div>
          </section>
          <button className={`btn btn-primary btn-block sticky-cta ${showingDemo ? 'demo-locked' : ''}`} disabled={!report} onClick={sendToCoach}>
            <Icon name="spark" size={16} /> {showingDemo ? 'Capture a set to unlock AI' : 'Send to AI Coach'}
          </button>
        </div>
      </div>
    </div>
  )
}
