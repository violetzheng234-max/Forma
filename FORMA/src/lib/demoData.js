// Presentation-only examples. Never pass these values to storage or coaching.
export const SAMPLE_ACTIVITY = Object.freeze({ kcal: 286, minutes: 35, workouts: 4, sets: 12 })

export function activityPresentation(activity, watch = {}) {
  const demo = !watch.connected && !activity.sets && !activity.minutes && !activity.workouts
  const heartRateDemo = !watch.connected
  return {
    activity: demo ? SAMPLE_ACTIVITY : activity,
    demo,
    heartRateDemo,
    heartRate: heartRateDemo ? 72 : (watch.heartRate > 0 ? watch.heartRate : '—'),
  }
}

export function weeklyPresentation(state, stats, snapshot) {
  const demo = !state.watch?.connected && !state.logs?.length && !state.sessions?.length
  if (!demo) return { demo, stats, snapshot }
  const days = Math.min(2, state.plan?.sessions?.length || 3)
  return {
    demo,
    stats: { ...stats, days, sessions: days, volume: 2840 },
    snapshot: { ...snapshot, sets: 24, minutes: 78, avgRpe: 7.2, volDelta: 12.4, formScore: 86 },
  }
}
