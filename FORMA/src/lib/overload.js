import { EXERCISE_MAP } from '../data/exercises'
import { volumeOf } from './storage'

export function suggestOverload(logs, exerciseId) {
  const history = logs
    .filter((l) => l.exerciseId === exerciseId)
    .sort((a, b) => a.at - b.at)
    .slice(-4)
  if (history.length < 2) {
    return {
      action: 'establish',
      title: 'Log two quality sessions first',
      copy: 'Progressive overload needs a baseline. Hit the target repetitions with an honest perceived-effort rating before we add load.',
    }
  }

  const last = history[history.length - 1]
  const prev = history[history.length - 2]
  const lastAvgRpe = avgRpe(last)
  const lastHit = hitTarget(last)
  const prevHit = hitTarget(prev)
  const lastW = topWeight(last)
  const ex = EXERCISE_MAP[exerciseId]

  if (lastAvgRpe >= 9) {
    return {
      action: 'deload',
      title: 'Hold or drop 5–10%',
      copy: `Perceived effort ${lastAvgRpe.toFixed(1)} says the nervous system is cooked. Keep ${lastW}${unit(last)} or reduce load, and own the same range with cleaner form.`,
      nextWeight: round2(lastW * 0.92),
      nextReps: last.targetReps,
    }
  }
  if (lastHit && prevHit && lastAvgRpe <= 7.5) {
    const bump = last.unit === 'sec' ? 5 : lastW >= 40 ? 2.5 : 1
    return {
      action: 'add-load',
      title: `Add ${bump}${last.unit === 'sec' ? ' seconds' : ' kilograms'}`,
      copy: `Two consecutive target hits on ${ex?.name || 'this lift'} at a sustainable perceived effort. Small jump. Do not chase a new max — chase the same form score.`,
      nextWeight: last.unit === 'sec' ? lastW : round2(lastW + bump),
      nextReps: last.targetReps,
    }
  }
  if (lastHit && lastAvgRpe <= 8) {
    return {
      action: 'add-reps',
      title: 'Add 1–2 reps',
      copy: 'Load is fine. Earn the next plate by filling the rep range first.',
      nextWeight: lastW,
      nextReps: (last.targetReps || 8) + 1,
    }
  }
  return {
    action: 'maintain',
    title: 'Repeat the dose',
    copy: 'You have not double-hit the target yet, or fatigue is still moderate. Own this weight for another session.',
    nextWeight: lastW,
    nextReps: last.targetReps,
  }
}

export function weeklyStats(logs) {
  const now = Date.now()
  const week = 7 * 24 * 3600 * 1000
  const thisWeek = logs.filter((l) => now - l.at < week)
  const lastWeek = logs.filter((l) => now - l.at >= week && now - l.at < week * 2)
  const days = new Set(thisWeek.map((l) => new Date(l.at).toDateString())).size
  const volume = thisWeek.reduce((s, l) => s + volumeOf(l), 0)
  const lastVol = lastWeek.reduce((s, l) => s + volumeOf(l), 0)
  return { days, volume, lastVol, sessions: thisWeek.length }
}

export function streakWeeks(sessions) {
  if (!sessions?.length) return 0
  const weeks = new Set(
    sessions.map((s) => {
      const d = new Date(s.at)
      const onejan = new Date(d.getFullYear(), 0, 1)
      return `${d.getFullYear()}-${Math.ceil(((d - onejan) / 86400000 + onejan.getDay() + 1) / 7)}`
    })
  )
  return weeks.size
}

export function prsFrom(logs) {
  const map = {}
  for (const log of logs) {
    const w = topWeight(log)
    const vol = volumeOf(log)
    const cur = map[log.exerciseId] || { weight: 0, volume: 0, reps: 0, name: log.name }
    if (w > cur.weight) cur.weight = w
    if (vol > cur.volume) cur.volume = vol
    const bestRep = Math.max(0, ...(log.sets || []).map((s) => Number(s.reps) || 0))
    if (bestRep > cur.reps) cur.reps = bestRep
    cur.name = log.name
    map[log.exerciseId] = cur
  }
  return map
}

export function trend(logs, exerciseId) {
  return logs
    .filter((l) => !exerciseId || l.exerciseId === exerciseId)
    .sort((a, b) => a.at - b.at)
    .slice(-10)
    .map((l) => ({ at: l.at, volume: volumeOf(l), weight: topWeight(l) }))
}

export function weeklyVolumeSeries(logs, weeks = 6) {
  const WEEK = 7 * 24 * 3600 * 1000
  const now = Date.now()
  const list = logs || []
  const buckets = []
  for (let i = weeks - 1; i >= 0; i--) {
    const end = now - i * WEEK
    const start = end - WEEK
    const volume = list
      .filter((l) => l.at > start && l.at <= end)
      .reduce((s, l) => s + volumeOf(l), 0)
    buckets.push({
      volume,
      label: i === 0 ? 'Now' : `-${i}w`,
    })
  }
  const first = buckets.findIndex((b) => b.volume > 0)
  if (first <= 0) return buckets
  const keepFrom = Math.min(first, Math.max(0, buckets.length - 4))
  return buckets.slice(keepFrom)
}

function avgRpe(log) {
  const r = (log.sets || []).map((s) => Number(s.rpe)).filter(Boolean)
  if (!r.length) return 7
  return r.reduce((a, b) => a + b, 0) / r.length
}

function hitTarget(log) {
  const target = log.targetReps || 0
  if (!target) return false
  const sets = log.sets || []
  if (!sets.length) return false
  return sets.every((s) => Number(s.reps) >= target)
}

function topWeight(log) {
  return Math.max(0, ...(log.sets || []).map((s) => Number(s.weight) || 0))
}

function round2(n) {
  return Math.round(n * 2) / 2
}

function unit(log) {
  return log.unit === 'sec' ? ' seconds' : ' kilograms'
}
