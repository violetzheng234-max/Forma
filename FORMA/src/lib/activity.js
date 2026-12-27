function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function todayActivity(logs = [], sessions = []) {
  const from = startOfToday()
  const dayLogs = logs.filter((l) => l.at >= from)
  const daySessions = sessions.filter((s) => s.at >= from)
  const workouts = new Set(dayLogs.map((l) => l.exerciseId)).size
  const sets = dayLogs.reduce((n, l) => n + (l.sets?.length || 0), 0)
  const minutes = daySessions.reduce((n, s) => n + (Number(s.minutes) || 0), 0) || Math.round(sets * 2.4)
  const kcal = minutes ? Math.round(minutes * 8.1) : 0
  return { workouts, kcal, minutes, sets }
}

export function splitHeroNumber(value) {
  const n = Math.max(0, Number(value) || 0)
  const [intPart, dec = '0'] = n.toFixed(1).split('.')
  const pretty = Number(intPart).toLocaleString('en-US')
  if (pretty.length <= 1) return { head: pretty, accent: '', frac: `.${dec}` }
  return { head: pretty.slice(0, -1), accent: pretty.slice(-1), frac: `.${dec}` }
}

export function dayRangeCap(metric, profile, current) {
  const w = Number(profile?.weightKg) || 65
  const goal = profile?.goal
  let raw = 3
  if (metric === 'kcal') {
    raw = Math.round(w * (goal === 'conditioning' ? 8 : goal === 'hypertrophy' ? 6 : 5))
  } else if (metric === 'minutes') {
    raw = goal === 'conditioning' ? 60 : 45
  } else {
    raw = Math.max(3, Number(profile?.days) || 3)
  }
  const n = Math.max(raw, Number(current) || 0, 1)
  if (n <= 10) return Math.ceil(n)
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1)
  return Math.ceil(n / mag) * mag
}

export function dayRangeLayout(value, max) {
  const cap = Math.max(max, 1)
  const pct = Math.min(1, Math.max(0, (Number(value) || 0) / cap))
  const band = 0.2
  let start = pct - band * 0.38
  let end = start + band
  if (start < 0) {
    end = Math.min(1, end - start)
    start = 0
  }
  if (end > 1) {
    start = Math.max(0, start - (end - 1))
    end = 1
  }
  return { cap, pct, start, width: end - start }
}

export function formatDuration(minutes) {
  const m = Math.max(0, Number(minutes) || 0)
  const h = Math.floor(m / 60)
  const rem = m % 60
  if (h) return `${h} hours ${rem} minutes`
  return `${rem} minutes`
}

export function generatePairCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}
