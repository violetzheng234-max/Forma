const KEY = 'forma.v1'

const empty = {
  onboarded: false,
  profile: {
    name: '',
    experience: 'beginner',
    days: 3,
    equipment: 'dumbbells',
    goal: 'habit',
    gender: '',
    heightCm: '',
    weightKg: '',
    age: '',
    ageBand: '',
    planId: 'full-body',
    dailyMoves: ['goblet-squat', 'push-up', 'plank'],
    roomScale: 'spare',
    roomExtras: [],
    sessionHour: 7,
    athleteId: '',
  },
  settings: {
    language: 'en',
    senior: false,
    eyeCare: false,
    units: 'kg',
    restBeep: true,
    haptics: true,
    reminders: false,
  },
  plan: null,
  logs: [],
  sessions: [],
  lastReport: null,
  lastAi: null,
  prs: {},
  battles: [],
  theme: 'day',
  watch: {
    connected: false,
    name: '',
    code: '',
    heartRate: null,
    connectedAt: null,
  },
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return structuredClone(empty)
    const parsed = JSON.parse(raw)
    return {
      ...structuredClone(empty),
      ...parsed,
      theme: 'day',
      profile: { ...empty.profile, ...(parsed.profile || {}) },
      settings: { ...empty.settings, ...(parsed.settings || {}) },
      watch: { ...empty.watch, ...(parsed.watch || {}) },
    }
  } catch {
    return structuredClone(empty)
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state))
}

export function resetState() {
  localStorage.removeItem(KEY)
}

export function volumeOf(log) {
  return (log.sets || []).reduce((sum, s) => sum + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0)
}
