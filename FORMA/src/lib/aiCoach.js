export function buildAiReport({ report, exercise, profile, suggestion }) {
  if (!report || !exercise) return null
  const under = (report.muscles || []).filter((m) => m.status === 'underactive')
  const over = (report.muscles || []).filter((m) => m.status === 'overactive')
  const high = (report.checks || []).filter((c) => c.severity === 'high')
  const form = report.score

  const headline =
    form >= 84
      ? `The pattern is durable. ${exercise.name} is loading the intended chain.`
      : form >= 68
        ? `The skeleton of ${exercise.name} is there, but a compensation is stealing the set.`
        : `${exercise.name} is currently a compensation pattern, not a strength pattern.`

  const force = forceNarrative(report, exercise)
  const injury = injuryNarrative(report, exercise)
  const program = programNarrative({ form, profile, suggestion, exercise })
  const drills = drillList(exercise, high)

  const sections = [
    { id: 'read', title: 'Clinical read', body: headline },
    { id: 'force', title: 'Force & recruitment', body: force },
    { id: 'injury', title: 'Tissue risk', body: injury },
    { id: 'program', title: 'Next dose', body: program },
  ]

  return {
    at: Date.now(),
    exerciseId: exercise.id,
    score: form,
    headline,
    sections,
    drills,
    under,
    over,
    suggestion,
  }
}

function forceNarrative(report, exercise) {
  const muscles = report.muscles || []
  const primary = muscles.filter((m) => m.isPrimary)
  const quiet = primary.filter((m) => m.status === 'underactive').map((m) => m.name)
  const loud = muscles.filter((m) => m.status === 'overactive').map((m) => m.name)
  const joints = report.joints || {}
  const bits = []
  if (quiet.length) {
    bits.push(`${quiet.join(' + ')} ${quiet.length > 1 ? 'are' : 'is'} under-recruited for a ${exercise.pattern.toLowerCase()} pattern.`)
  } else {
    bits.push(`${exercise.primary.join(' and ')} are producing the majority of the moment, which is what we want.`)
  }
  if (loud.length) {
    bits.push(`${loud.join(' + ')} are covering. That is a substitution, not extra strength.`)
  }
  if (joints.torso != null) {
    bits.push(`Torso inclination is ~${Math.round(joints.torso)}°, which ${joints.torso > 42 ? 'shifts the moment arm onto the lumbar extensors' : 'keeps the load mostly on the hips and legs'}.`)
  }
  if (joints.knee != null && exercise.pattern === 'Squat') {
    bits.push(`Knee angle ~${Math.round(joints.knee)}° at the sampled position ${joints.knee > 110 ? 'means the glutes never reach a length that can produce force' : 'is in a range where quads and glutes can share'}.`)
  }
  return bits.join(' ')
}

function injuryNarrative(report, exercise) {
  const risks = report.injuryRisk || []
  if (!risks.length) {
    return `No elevated red-flag pattern on this sample of ${exercise.name}. Keep filming from a 45° angle so valgus and spinal flexion cannot hide.`
  }
  return risks
    .map((r) => `${r.region}: ${r.note}`)
    .join(' ')
}

function programNarrative({ form, profile, suggestion, exercise }) {
  const goal = profile?.goal
  let line = `Goal is ${goal || 'habit'}. `
  if (form < 65) {
    line += `Do not add load to ${exercise.name}. Drop 10–20% and buy back positions. Strength on a broken pattern is just a louder injury.`
  } else if (suggestion?.action === 'add-load') {
    line += suggestion.copy
  } else if (suggestion?.action === 'deload') {
    line += suggestion.copy
  } else {
    line += `Hold the current dose until form sits above 80 for two sessions in a row. Then take the smallest plate.`
  }
  return line
}

function drillList(exercise, high) {
  const map = {
    'back-squat': ['Box squat to a parallel target', 'Goblet squat with a pause', 'Banded knee-out squat'],
    'conventional-deadlift': ['Hip-hinge dowel drill', 'Pause deadlift at the knee', '90/90 breathing brace'],
    'romanian-deadlift': ['Wall-reach hip hinge', 'Single-leg RDL to a target', 'Hamstring isometric at mid-range'],
    'bench-press': ['Scap-set holds on the bench', 'Tempo 3-1-1 press', 'Floor press to limit flare'],
    'push-up': ['Elevated push-up with a long plank', 'Dead-bug to groove the ribs', 'Serratus wall slide'],
    'overhead-press': ['Wall slide with rib-down', 'Half-kneeling landmine press', 'Glute squeeze before each press'],
    'pull-up': ['Scapular pull-ups', 'Hollow-body hang', 'Lat pulldown with a 2s pause'],
    'plank': ['Short-lever plank, 20s perfect', 'Dead bug', 'Glute set before every hold'],
    'lunge': ['Split squat with front-foot heel wedge', 'Short-pause bottom lunges', 'Side-lying hip abduction'],
  }
  const extra = []
  if (high.some((c) => c.title.includes('Knee'))) extra.push('Mini-band lateral walk, 2×15')
  if (high.some((c) => c.title.includes('Rib') || c.title.includes('Plank') || c.title.includes('brace'))) {
    extra.push('90/90 breathing, 5 breaths before the set')
  }
  if (high.some((c) => c.title.includes('Shoulder') || c.title.includes('Press'))) {
    extra.push('Prone Y-T-W, slow, 2×8')
  }
  const base = map[exercise.id] || ['Film one slow eccentric', 'Cut load 15%', 'Pause 1s in the weakest position']
  return [...base, ...extra].slice(0, 4)
}

export function coachReply(question, report, exercise) {
  const q = question.toLowerCase()
  if (q.includes('injur') || q.includes('pain') || q.includes('hurt')) {
    return report?.injuryRisk?.length
      ? `Pain is a stop sign, not a cue. The current pattern flags ${report.injuryRisk[0].region.toLowerCase()}. Unload, film a bodyweight version, and only add load when that region scores above 80. If pain is sharp or radiating, this lab is not a clinic — get a licensed eye on it.`
      : `Nothing in the last capture looks like a tissue alarm, but pain always wins. Reduce range, reduce load, and keep the brace. If it persists, see a clinician — FORMA grades movement, it does not diagnose.`
  }
  if (q.includes('muscle') || q.includes('glut') || q.includes('feel')) {
    const under = (report?.muscles || []).find((m) => m.status === 'underactive')
    return under
      ? `You are probably not feeling ${under.name} because ${under.name} is underactive on this capture. Slow the eccentric, pause at the position where it should lengthen, and cut the load until that muscle is the one that fails the set.`
      : `Recruitment looks on-target. If you still cannot feel the prime movers, slow down and own a full pause — sensation often follows position, not effort.`
  }
  if (q.includes('weight') || q.includes('progress') || q.includes('heavier')) {
    return report?.score >= 80
      ? `Form can tolerate a small jump. Add the smallest plate or 1–2 reps, then re-film. If the score drops below 75, the extra load was ego, not overload.`
      : `Do not go heavier. ${exercise?.name || 'This lift'} is scoring ${report?.score ?? 'low'}. Buy the position back first.`
  }
  if (q.includes('standard') || q.includes('form') || q.includes('fix')) {
    const fault = report?.faults?.[0]
    return fault
      ? `Start with ${fault.title.toLowerCase()}. Cue: ${fault.issue} That single change usually restores the intended muscle.`
      : `Keep the current cues. The pattern is already close to the standard pose.`
  }
  return `I am reading ${exercise?.name || 'the last capture'} at ${report?.score ?? '—'} / 100. Ask me about load, a muscle you cannot feel, pain, or the first cue to fix — I will stay specific to this capture.`
}
