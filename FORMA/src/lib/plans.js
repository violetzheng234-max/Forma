import { byEquipment, EXERCISE_MAP, TRAINING_PLANS } from '../data/exercises'

const TEMPLATES = {
  3: [
    { name: 'Full Body A', focus: 'Squat + press' },
    { name: 'Full Body B', focus: 'Hinge + pull' },
    { name: 'Full Body C', focus: 'Lunge + core' },
  ],
  4: [
    { name: 'Upper A', focus: 'Horizontal press & pull' },
    { name: 'Lower A', focus: 'Squat pattern' },
    { name: 'Upper B', focus: 'Vertical press & pull' },
    { name: 'Lower B', focus: 'Hinge pattern' },
  ],
  5: [
    { name: 'Push', focus: 'Chest, shoulders, triceps' },
    { name: 'Pull', focus: 'Back, biceps, rear delts' },
    { name: 'Legs', focus: 'Squat & lunge' },
    { name: 'Upper Athletic', focus: 'Press + row density' },
    { name: 'Hinge & Core', focus: 'Posterior chain' },
  ],
}

const SLOTS = {
  3: {
    beginner: [
      ['goblet-squat', 'push-up', 'dumbbell-row', 'hip-thrust', 'plank'],
      ['romanian-deadlift', 'overhead-press', 'lunge', 'face-pull', 'dead-bug'],
      ['bulgarian-split-squat', 'dumbbell-press', 'lat-pulldown', 'glute-bridge', 'mountain-climber'],
    ],
    intermediate: [
      ['back-squat', 'bench-press', 'dumbbell-row', 'hip-thrust', 'plank'],
      ['conventional-deadlift', 'overhead-press', 'pull-up', 'lunge', 'dead-bug'],
      ['bulgarian-split-squat', 'dumbbell-press', 'face-pull', 'romanian-deadlift', 'calf-raise'],
    ],
    advanced: [
      ['back-squat', 'bench-press', 'pull-up', 'romanian-deadlift', 'plank'],
      ['conventional-deadlift', 'overhead-press', 'dumbbell-row', 'bulgarian-split-squat', 'face-pull'],
      ['goblet-squat', 'dumbbell-press', 'lat-pulldown', 'hip-thrust', 'dead-bug'],
    ],
  },
  4: {
    beginner: [
      ['push-up', 'dumbbell-press', 'overhead-press', 'tricep-extension', 'plank'],
      ['goblet-squat', 'lunge', 'hip-thrust', 'calf-raise', 'dead-bug'],
      ['dumbbell-row', 'lat-pulldown', 'face-pull', 'bicep-curl', 'plank'],
      ['romanian-deadlift', 'bulgarian-split-squat', 'glute-bridge', 'mountain-climber', 'dead-bug'],
    ],
    intermediate: [
      ['bench-press', 'dumbbell-press', 'overhead-press', 'tricep-extension', 'plank'],
      ['back-squat', 'bulgarian-split-squat', 'leg-press', 'calf-raise', 'dead-bug'],
      ['pull-up', 'dumbbell-row', 'face-pull', 'bicep-curl', 'plank'],
      ['conventional-deadlift', 'romanian-deadlift', 'hip-thrust', 'lunge', 'dead-bug'],
    ],
    advanced: [
      ['bench-press', 'overhead-press', 'dumbbell-press', 'lateral-raise', 'tricep-extension'],
      ['back-squat', 'bulgarian-split-squat', 'leg-press', 'lunge', 'calf-raise'],
      ['pull-up', 'dumbbell-row', 'lat-pulldown', 'face-pull', 'bicep-curl'],
      ['conventional-deadlift', 'romanian-deadlift', 'hip-thrust', 'mountain-climber', 'plank'],
    ],
  },
  5: {
    beginner: [
      ['push-up', 'dumbbell-press', 'lateral-raise', 'tricep-extension', 'plank'],
      ['dumbbell-row', 'lat-pulldown', 'face-pull', 'bicep-curl', 'dead-bug'],
      ['goblet-squat', 'lunge', 'leg-press', 'calf-raise', 'plank'],
      ['overhead-press', 'push-up', 'dumbbell-row', 'plank', 'mountain-climber'],
      ['romanian-deadlift', 'hip-thrust', 'glute-bridge', 'dead-bug', 'calf-raise'],
    ],
    intermediate: [
      ['bench-press', 'overhead-press', 'lateral-raise', 'tricep-extension', 'push-up'],
      ['pull-up', 'dumbbell-row', 'face-pull', 'bicep-curl', 'plank'],
      ['back-squat', 'bulgarian-split-squat', 'leg-press', 'calf-raise', 'lunge'],
      ['dumbbell-press', 'lat-pulldown', 'face-pull', 'plank', 'mountain-climber'],
      ['romanian-deadlift', 'hip-thrust', 'dead-bug', 'glute-bridge', 'calf-raise'],
    ],
    advanced: [
      ['bench-press', 'overhead-press', 'dumbbell-press', 'lateral-raise', 'tricep-extension'],
      ['pull-up', 'dumbbell-row', 'lat-pulldown', 'face-pull', 'bicep-curl'],
      ['back-squat', 'bulgarian-split-squat', 'leg-press', 'lunge', 'calf-raise'],
      ['bench-press', 'pull-up', 'overhead-press', 'dumbbell-row', 'plank'],
      ['conventional-deadlift', 'romanian-deadlift', 'hip-thrust', 'dead-bug', 'mountain-climber'],
    ],
  },
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const AGE_BANDS = [
  { id: 'youth', min: 13, max: 17, age: 16 },
  { id: 'young', min: 18, max: 29, age: 24 },
  { id: 'adult', min: 30, max: 44, age: 36 },
  { id: 'midlife', min: 45, max: 59, age: 52 },
  { id: 'senior', min: 60, max: 120, age: 65 },
]

export function bandFromAge(age) {
  const n = Number(age)
  if (!n) return ''
  return AGE_BANDS.find((b) => n >= b.min && n <= b.max)?.id || ''
}

export function ageFromBand(id) {
  return AGE_BANDS.find((b) => b.id === id)?.age || ''
}

export function ageBandOf(profile) {
  if (profile?.ageBand) return profile.ageBand
  return bandFromAge(profile?.age) || 'adult'
}

export function generatePlan(profile) {
  const planMeta = TRAINING_PLANS.find((p) => p.id === profile.planId)
  const days = Number(planMeta?.days || profile.days) || 3
  const exp = profile.experience || 'beginner'
  const templates = TEMPLATES[days]
  const slots = SLOTS[days][exp] || SLOTS[days].beginner
  const allowed = new Set(byEquipment(profile.equipment).map((e) => e.id))
  const scheduleDays = pickDays(days)

  const sessions = templates.map((t, i) => {
    const ids = (slots[i] || slots[0]).map((id) => fallback(id, allowed, profile.equipment))
    const unique = [...new Set(ids)].slice(0, 5)
    return {
      id: `d${i + 1}`,
      name: t.name,
      focus: t.focus,
      weekday: scheduleDays[i],
      hour: Number(profile.sessionHour) || 7,
      exercises: unique.map((id) => toBlock(id, profile)),
    }
  })

  return {
    generatedAt: Date.now(),
    days,
    planId: planMeta?.id || 'full-body',
    goal: profile.goal,
    sessions: weaveDailyMoves(sessions, profile.dailyMoves, profile, allowed),
  }
}

function weaveDailyMoves(sessions, dailyMoves, profile, allowed) {
  const moves = (dailyMoves || []).filter((id) => EXERCISE_MAP[id] && (allowed.has(id) || EXERCISE_MAP[id].equipment?.includes('bodyweight')))
  if (!moves.length) return sessions
  let cursor = 0
  return sessions.map((session) => {
    const ids = session.exercises.map((e) => e.exerciseId)
    const missing = moves.filter((id) => !ids.includes(id))
    if (!missing.length) return session
    const pick = fallback(missing[cursor % missing.length], allowed, profile.equipment)
    cursor += 1
    if (ids.includes(pick)) return session
    const nextIds = ids.length < 5 ? [...ids, pick] : [...ids.slice(0, 4), pick]
    return { ...session, exercises: nextIds.map((id) => toBlock(id, profile)) }
  })
}

function pickDays(n) {
  if (n === 3) return ['Mon', 'Wed', 'Fri']
  if (n === 4) return ['Mon', 'Tue', 'Thu', 'Fri']
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
}

function fallback(id, allowed, equipment) {
  if (allowed.has(id) && EXERCISE_MAP[id]) return id
  const pool = byEquipment(equipment)
  const original = EXERCISE_MAP[id]
  const alt = original?.alternatives?.find((a) => allowed.has(a) && EXERCISE_MAP[a])
  if (alt) return alt
  return pool[0]?.id || 'plank'
}

function toBlock(id, profile) {
  const ex = EXERCISE_MAP[id]
  const goal = profile.goal
  let sets = ex.defaultSets
  let reps = ex.defaultReps
  let rest = ex.restSec
  if (goal === 'strength') {
    sets = Math.min(5, sets + 1)
    reps = Math.max(4, Math.round(reps * 0.7))
    rest += 30
  } else if (goal === 'hypertrophy') {
    reps = Math.max(8, reps)
    rest = Math.max(75, rest - 15)
  } else if (goal === 'conditioning') {
    rest = Math.max(30, rest - 45)
    reps = Math.max(10, reps)
  } else if (goal === 'habit') {
    sets = Math.max(2, sets - 1)
  }
  if (profile.experience === 'beginner') sets = Math.max(2, sets - 1)
  const band = ageBandOf(profile)
  const kg = Number(profile.weightKg) || 0
  if (band === 'youth') {
    sets = Math.max(2, sets - 1)
    rest += 20
    if (ex.unit !== 'sec') reps = Math.max(8, Math.round(reps * 0.9))
  } else if (band === 'young') {
    if (goal === 'strength' || goal === 'hypertrophy') sets = Math.min(5, sets + 1)
    rest = Math.max(45, rest - 10)
  } else if (band === 'midlife') {
    rest += 15
    if (ex.unit !== 'sec') reps = Math.max(6, Math.round(reps * 0.95))
  } else if (band === 'senior') {
    sets = Math.max(2, sets - 1)
    rest += 25
    if (ex.unit !== 'sec') reps = Math.max(6, Math.round(reps * 0.85))
  }
  if (kg >= 110) rest += 15
  else if (kg >= 95) rest += 8
  if (ex.unit === 'sec') {
    reps = goal === 'habit' ? 25 : band === 'senior' ? 30 : band === 'youth' ? 30 : 40
  }
  return {
    exerciseId: id,
    name: ex.name,
    sets,
    reps,
    rest,
    unit: ex.unit || 'reps',
    alternatives: ex.alternatives || [],
  }
}

export function formatWork(ex) {
  const sets = ex.sets ?? ex.defaultSets
  const reps = ex.reps ?? ex.defaultReps
  const rest = ex.rest ?? ex.restSec
  const quantity = ex.unit === 'sec'
    ? `${sets} sets × ${reps} seconds`
    : `${sets} sets × ${reps} repetitions`
  return `${quantity} · rest ${rest} seconds`
}

export function todaySession(plan) {
  if (!plan?.sessions?.length) return null
  const day = WEEKDAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1]
  return plan.sessions.find((s) => s.weekday === day) || null
}

export { WEEKDAYS }
