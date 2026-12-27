import { useId } from 'react'
import { POSE_CONNECTIONS } from '../lib/biomechanics'

export function drawPose(ctx, landmarks, width, height, faults = []) {
  if (!ctx || !landmarks) return
  ctx.clearRect(0, 0, width, height)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.shadowColor = 'rgba(80, 255, 90, 0.85)'
  ctx.shadowBlur = 6
  ctx.lineWidth = 3.4
  ctx.strokeStyle = '#5CFF6A'
  for (const [a, b] of POSE_CONNECTIONS) {
    const pa = landmarks[a]
    const pb = landmarks[b]
    if (!pa || !pb || (pa.visibility ?? 1) < 0.22 || (pb.visibility ?? 1) < 0.22) continue
    ctx.beginPath()
    ctx.moveTo(pa.x * width, pa.y * height)
    ctx.lineTo(pb.x * width, pb.y * height)
    ctx.stroke()
  }
  const hot = hotJoints(faults)
  landmarks.forEach((p, i) => {
    if ((p.visibility ?? 1) < 0.22) return
    const x = p.x * width
    const y = p.y * height
    const problem = hot.has(i)
    ctx.beginPath()
    ctx.shadowBlur = 8
    ctx.shadowColor = problem ? 'rgba(255, 240, 80, 0.95)' : 'rgba(90, 255, 110, 1)'
    ctx.fillStyle = problem ? '#FFF36A' : '#7DFF55'
    ctx.arc(x, y, problem ? 7 : 5.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.shadowBlur = 0
    ctx.fillStyle = problem ? '#111' : '#06330c'
    ctx.arc(x, y, problem ? 2.2 : 1.8, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.shadowBlur = 0
}

function hotJoints(faults) {
  const set = new Set()
  for (const f of faults) {
    const t = (f.title + f.region).toLowerCase()
    if (t.includes('knee')) [25, 26].forEach((n) => set.add(n))
    if (t.includes('hip') || t.includes('hinge') || t.includes('bridge')) [23, 24].forEach((n) => set.add(n))
    if (t.includes('shoulder') || t.includes('press') || t.includes('raise')) [11, 12].forEach((n) => set.add(n))
    if (t.includes('elbow') || t.includes('curl') || t.includes('row')) [13, 14].forEach((n) => set.add(n))
    if (t.includes('wrist')) [15, 16].forEach((n) => set.add(n))
    if (t.includes('spine') || t.includes('torso') || t.includes('rib') || t.includes('plank')) [11, 12, 23, 24].forEach((n) => set.add(n))
    if (t.includes('heel') || t.includes('ankle')) [27, 28, 29, 30].forEach((n) => set.add(n))
  }
  return set
}

export function formatClock(totalSec) {
  const s = Math.max(0, Math.floor(totalSec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

function smoothLine(pts) {
  if (pts.length === 0) return ''
  if (pts.length === 1) return `M${pts[0].x},${pts[0].y}`
  if (pts.length === 2) return `M${pts[0].x},${pts[0].y} L${pts[1].x},${pts[1].y}`
  let d = `M${pts[0].x},${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`
  }
  return d
}

export function Sparkline({ points, labels = [] }) {
  const uid = useId().replace(/:/g, '')
  const w = 320
  const h = 108
  const top = 14
  const bottom = 86
  const raw = (points || []).map((v) => Number(v)).filter((n) => Number.isFinite(n))
  const empty = raw.length === 0 || raw.every((v) => v <= 0)
  const data = empty ? [0, 0] : raw.length === 1 ? [raw[0], raw[0]] : raw
  const max = Math.max(...data, 1)
  const pts = data.map((v, i) => ({
    x: 8 + (i / Math.max(1, data.length - 1)) * (w - 16),
    y: empty ? (top + bottom) / 2 : top + ((max - v) / max) * (bottom - top),
    v,
  }))
  const line = smoothLine(pts)
  const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${bottom} L${pts[0].x.toFixed(1)},${bottom} Z`
  return (
    <div className={`vol-chart ${empty ? 'is-empty' : ''}`}>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="108" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={`vol-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.38" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((t) => {
          const y = top + t * (bottom - top)
          return <line key={t} className="vol-grid" x1="8" x2={w - 8} y1={y} y2={y} />
        })}
        <path className="vol-area" d={area} fill={`url(#vol-fill-${uid})`} />
        <path className="vol-line" d={line} fill="none" />
        {pts.map((p, i) => (
          <circle
            key={i}
            className={i === pts.length - 1 ? 'vol-dot is-now' : 'vol-dot'}
            cx={p.x}
            cy={p.y}
            r={i === pts.length - 1 ? 4.2 : 3}
          />
        ))}
      </svg>
      {labels.length ? (
        <div className="vol-labels">
          {labels.map((lab) => (
            <span key={lab}>{lab}</span>
          ))}
        </div>
      ) : null}
    </div>
  )
}
