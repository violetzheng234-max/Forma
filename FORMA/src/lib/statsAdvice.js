import { EXERCISE_MAP } from '../data/exercises'
import { volumeOf } from './storage'
import { suggestOverload, weeklyStats } from './overload'

const WEEK = 7 * 24 * 3600 * 1000

function avg(nums) {
  const xs = nums.filter((n) => Number.isFinite(n))
  if (!xs.length) return null
  return xs.reduce((a, b) => a + b, 0) / xs.length
}

function rpeOf(log) {
  return avg((log.sets || []).map((s) => Number(s.rpe)))
}

function patternOf(id) {
  const p = EXERCISE_MAP[id]?.pattern || 'Other'
  if (p.includes('Squat') || p.includes('Lunge')) return 'Squat / lunge'
  if (p.includes('Hinge') || p === 'Bridge') return 'Hinge'
  if (p.includes('Press')) return 'Press'
  if (p.includes('Pull') || p.includes('Rotation')) return 'Pull'
  if (p === 'Anti-extension' || p === 'Core') return 'Core'
  return p
}

export function trainingSnapshot(state) {
  const logs = state.logs || []
  const profile = state.profile || {}
  const now = Date.now()
  const week = logs.filter((l) => now - l.at < WEEK)
  const stats = weeklyStats(logs)
  const sets = week.reduce((n, l) => n + (l.sets?.length || 0), 0)
  const minutes = (state.sessions || [])
    .filter((s) => now - s.at < WEEK)
    .reduce((n, s) => n + (Number(s.minutes) || 0), 0)
  const rpes = week.flatMap((l) => (l.sets || []).map((s) => Number(s.rpe)).filter(Boolean))
  const h = Number(profile.heightCm)
  const w = Number(profile.weightKg)
  const bmi = h && w ? +(w / (h / 100) ** 2).toFixed(1) : null
  const targetDays = Number(profile.days) || state.plan?.sessions?.length || 3
  const volDelta = stats.lastVol ? Math.round(((stats.volume - stats.lastVol) / stats.lastVol) * 100) : null
  const mix = {}
  for (const l of logs) {
    const key = patternOf(l.exerciseId)
    mix[key] = (mix[key] || 0) + volumeOf(l)
  }
  const patterns = Object.entries(mix)
    .map(([name, vol]) => ({ name, vol }))
    .sort((a, b) => b.vol - a.vol)
  const report = state.lastReport
  return {
    stats,
    sets,
    minutes,
    avgRpe: avg(rpes),
    bmi,
    weightKg: w || null,
    targetDays,
    volDelta,
    patterns,
    report,
    formScore: report?.score ?? null,
    exercise: EXERCISE_MAP[report?.exerciseId] || null,
  }
}

export function directedAdvice(state) {
  const profile = state.profile || {}
  const logs = state.logs || []
  const snap = trainingSnapshot(state)
  const report = state.lastReport
  const tips = []
  const push = (item) => tips.push(item)

  if (report) {
    const fault = report.faults?.[0]
    const under = (report.muscles || []).filter((m) => m.status === 'underactive')
    const risk = report.injuryRisk?.[0]
    const name = snap.exercise?.name || 'this lift'
    if (report.score < 68) {
      push({
        rank: 1,
        tag: 'Form',
        title: `Do not add load to ${name}`,
        why: `Last capture scored ${report.score}/100${fault ? ` — ${fault.title.toLowerCase()}` : ''}. Strength on a broken pattern is just a louder injury.`,
        do: fault?.issue || 'Film a bodyweight set, own the position, then re-score before any plate.',
        to: `/lab?ex=${report.exerciseId || ''}`,
        link: 'Re-film in Form Lab',
      })
    } else if (report.score < 84 && fault) {
      push({
        rank: 2,
        tag: 'Form',
        title: `Fix ${fault.title.toLowerCase()} first`,
        why: `${name} is close, but ${fault.region || 'this joint'} is still leaking force.`,
        do: fault.issue,
        to: `/lab?ex=${report.exerciseId || ''}`,
        link: 'Check the pattern',
      })
    } else if (report.score >= 84) {
      const overload = suggestOverload(logs, report.exerciseId)
      push({
        rank: 4,
        tag: 'Load',
        title: overload.title,
        why: `${name} scored ${report.score}/100. The pattern can take a small, honest jump.`,
        do: overload.copy,
        to: '/train',
        link: 'Log the next set',
      })
    }
    if (under.length) {
      push({
        rank: 3,
        tag: 'Recruit',
        title: `Wake up ${under[0].name}`,
        why: `${under.map((m) => m.name).join(' + ')} ${under.length > 1 ? 'are' : 'is'} underactive on the last skeleton read.`,
        do: `Slow the eccentric on ${name}, pause where ${under[0].name} should lengthen, and cut load until that muscle fails the set.`,
        to: '/coach',
        link: 'Ask the coach',
      })
    }
    if (risk) {
      push({
        rank: 1,
        tag: 'Tissue',
        title: `${risk.risk} risk · ${risk.region}`,
        why: risk.note,
        do: 'Reduce range and load this week. Pain still wins — FORMA grades movement, it does not diagnose.',
        to: '/coach',
        link: 'Read tissue notes',
      })
    }
  } else {
    push({
      rank: 2,
      tag: 'Form',
      title: 'You are training without a skeleton read',
      why: 'Logs show effort. Form Lab shows whether that effort is going into the intended muscle.',
      do: 'Film the first compound of the next session from a 45° angle.',
      to: '/lab',
      link: 'Open Form Lab',
    })
  }

  if (snap.stats.days < snap.targetDays) {
    push({
      rank: 2,
      tag: 'Frequency',
      title: `${snap.stats.days} of ${snap.targetDays} planned days`,
      why: `Goal is ${profile.goal || 'habit'}. Missing days cuts the dose more than a light session does.`,
      do: `Show up for the remaining ${snap.targetDays - snap.stats.days} day${snap.targetDays - snap.stats.days === 1 ? '' : 's'} this week, even if you drop a set.`,
      to: '/train',
      link: 'Open today’s session',
    })
  } else if (snap.stats.days >= snap.targetDays && snap.avgRpe != null && snap.avgRpe >= 8.6) {
    push({
      rank: 3,
      tag: 'Recovery',
      title: 'Frequency is fine. Fatigue is not',
      why: `Average effort this week is ${snap.avgRpe.toFixed(1)}. Hitting every day at that cost is how form unravels.`,
      do: 'Keep the sessions, drop 5–10% load, and chase cleaner positions instead of another PR.',
      to: '/train',
      link: 'Adjust the next set',
    })
  }

  if (snap.volDelta != null && snap.volDelta <= -20) {
    push({
      rank: 3,
      tag: 'Volume',
      title: `Volume is down ${Math.abs(snap.volDelta)}%`,
      why: 'A sharp drop usually means missed days or a hidden deload. Either is fine if it is chosen.',
      do: 'If you feel good, restore last week’s sets before adding load. If you feel cooked, keep the drop one more week.',
      to: '/train',
      link: 'Restore the dose',
    })
  } else if (snap.volDelta != null && snap.volDelta >= 25 && (snap.avgRpe || 0) >= 8) {
    push({
      rank: 2,
      tag: 'Volume',
      title: `Volume jumped ${snap.volDelta}% at high effort`,
      why: 'That is a spike, not progressive overload. Tissue and the brace usually fail a week later.',
      do: 'Hold this week’s volume. Do not add a set or a plate until average effort sits at 7–8.',
    })
  }

  const press = snap.patterns.find((p) => p.name === 'Press')?.vol || 0
  const pull = snap.patterns.find((p) => p.name === 'Pull')?.vol || 0
  if (press > 40 && pull * 1.25 < press) {
    push({
      rank: 4,
      tag: 'Balance',
      title: 'Press is outrunning pull',
      why: `Press volume is ${Math.round(press)} kg vs pull ${Math.round(pull)} kg. Shoulders get noisy when the back cannot set.`,
      do: 'Add a row or face-pull to the next upper session. Match a pulling set for every pressing set this week.',
      to: '/library',
      link: 'Browse pulls',
    })
  }
  const squat = snap.patterns.find((p) => p.name === 'Squat / lunge')?.vol || 0
  const hinge = snap.patterns.find((p) => p.name === 'Hinge')?.vol || 0
  if (squat > 40 && hinge * 1.3 < squat) {
    push({
      rank: 5,
      tag: 'Balance',
      title: 'Hinge is quieter than squat',
      why: 'A squat-heavy mix leaves hamstrings and the posterior chain under-dosed.',
      do: 'Keep the squat, but give the next session a Romanian deadlift or hip thrust as the first hinge.',
      to: '/train',
      link: 'See the week',
    })
  }

  if (profile.goal === 'hypertrophy' && snap.sets > 0 && snap.sets < snap.targetDays * 8) {
    push({
      rank: 5,
      tag: 'Dose',
      title: 'Hypertrophy needs more quality sets',
      why: `${snap.sets} working sets this week is a strength week, not a build week.`,
      do: 'Add one back-off set to the first two compounds. Stop one rep before the form score would drop.',
    })
  }
  if (profile.goal === 'strength' && snap.avgRpe != null && snap.avgRpe < 6.5 && snap.formScore >= 80) {
    push({
      rank: 5,
      tag: 'Dose',
      title: 'Effort is too polite for a strength block',
      why: `Average effort ${snap.avgRpe.toFixed(1)} with a durable pattern means the bar is not teaching the nervous system.`,
      do: 'Take the main lift to a true 7–8 effort. Keep the same form standard — do not grind a 9.',
    })
  }

  const hr = state.watch?.heartRate
  if (state.watch?.connected && hr >= 150) {
    push({
      rank: 3,
      tag: 'Watch',
      title: `Heart rate ${hr} on the watch`,
      why: 'That is a conditioning pulse, not a strength pulse. Compounds get sloppy when the heart is already racing.',
      do: 'Sit one extra minute between heavy sets. If it stays high at rest, skip the last accessory.',
    })
  }

  if (!tips.length) {
    push({
      rank: 6,
      tag: 'Next',
      title: 'Keep the current dose honest',
      why: 'No red flags in the logs or the last capture.',
      do: 'Film the first compound this week and log perceived effort on every working set. Advice gets sharper with both.',
      to: '/train',
      link: 'Start the session',
    })
  }

  const seen = new Set()
  return tips
    .sort((a, b) => a.rank - b.rank)
    .filter((t) => {
      if (seen.has(t.title)) return false
      seen.add(t.title)
      return true
    })
    .slice(0, 5)
}
