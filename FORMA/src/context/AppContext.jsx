import { createContext, useContext, useMemo, useState } from 'react'
import { loadState, saveState } from '../lib/storage'
import { ageFromBand, bandFromAge, generatePlan } from '../lib/plans'

function withAgeBand(profile) {
  const ageBand = profile?.ageBand || bandFromAge(profile?.age) || 'adult'
  return {
    ...profile,
    ageBand,
    age: profile?.age || ageFromBand(ageBand) || '',
  }
}
import { prsFrom } from '../lib/overload'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [state, setState] = useState(() => loadState())

  const commit = (patch) => {
    setState((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }
      saveState(next)
      return next
    })
  }

  const api = useMemo(
    () => ({
      state,
      completeOnboarding(profile) {
        const next = withAgeBand(profile)
        commit({ onboarded: true, profile: next, plan: generatePlan(next) })
      },
      rebuildPlan(profile) {
        const next = withAgeBand(profile)
        commit({ profile: next, plan: generatePlan(next) })
      },
      updateSettings(patch) {
        commit((prev) => ({
          ...prev,
          settings: { ...(prev.settings || {}), ...patch },
        }))
      },
      patchProfile(patch) {
        commit((prev) => ({
          ...prev,
          profile: { ...(prev.profile || {}), ...patch },
        }))
      },
      saveReport(report) {
        commit({ lastReport: report })
      },
      saveAi(ai) {
        commit({ lastAi: ai })
      },
      addLog(log) {
        commit((prev) => {
          const day = new Date(log.at).toDateString()
          const idx = prev.logs.findIndex(
            (l) => l.exerciseId === log.exerciseId && new Date(l.at).toDateString() === day
          )
          const logs = prev.logs.slice()
          if (idx >= 0) {
            logs[idx] = { ...logs[idx], sets: [...logs[idx].sets, ...log.sets] }
          } else {
            logs.push(log)
          }
          return { ...prev, logs, prs: prsFrom(logs) }
        })
      },
      retake() {
        commit({ onboarded: false })
      },
      addSession(session) {
        commit((prev) => ({ ...prev, sessions: [...prev.sessions, session] }))
      },
      addBattle(battle) {
        commit((prev) => ({ ...prev, battles: [battle, ...(prev.battles || [])].slice(0, 20) }))
      },
      setTheme(theme) {
        commit({ theme })
      },
      toggleTheme() {
        commit((prev) => ({ ...prev, theme: prev.theme === 'night' ? 'day' : 'night' }))
      },
      connectWatch(watch) {
        commit({
          watch: {
            connected: true,
            name: watch.name || 'FORMA Watch',
            code: watch.code || '',
            heartRate: watch.heartRate ?? null,
            connectedAt: Date.now(),
          },
        })
      },
      setHeartRate(heartRate) {
        commit((prev) => ({
          ...prev,
          watch: { ...(prev.watch || {}), heartRate },
        }))
      },
      disconnectWatch() {
        commit({
          watch: { connected: false, name: '', code: '', heartRate: null, connectedAt: null },
        })
      },
      reset() {
        localStorage.removeItem('forma.v1')
        setState(loadState())
      },
    }),
    [state]
  )

  return <AppContext.Provider value={api}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
