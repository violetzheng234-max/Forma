import { buildAiReport } from './aiCoach'

export function systemPrompt() {
  return `You are FORMA Intelligence, the in-app coach for a clinical-fitness product.
You read MediaPipe pose scores, joint angles, muscle estimates, and injury flags.
Reply in the same language the user writes in. Default to English if they write in English.
Be specific, concrete, and brief. No generic gym slogans.
Never diagnose medical conditions. If pain is sharp or radiating, tell them to see a clinician.
Structure a full analysis as short labeled blocks:
Clinical read
Force & recruitment
Tissue risk
Next dose
Corrective drills (3–4 bullets)
Keep total analysis under 280 words.`
}

export function reportMessages({ report, exercise, profile, suggestion }) {
  const snapshot = {
    lift: exercise?.name,
    pattern: exercise?.pattern,
    standardPose: exercise?.standardPose,
    score: report?.score,
    grade: report?.grade,
    phase: report?.phase,
    joints: report?.joints,
    faults: report?.faults,
    muscles: report?.muscles,
    injuryRisk: report?.injuryRisk,
    cues: report?.cues,
    athlete: {
      experience: profile?.experience,
      gender: profile?.gender,
      goal: profile?.goal,
      days: profile?.days,
      heightCm: profile?.heightCm,
      weightKg: profile?.weightKg,
      age: profile?.age,
      plan: profile?.planId,
      dailyMoves: profile?.dailyMoves,
      equipment: profile?.equipment,
      roomScale: profile?.roomScale,
      roomExtras: profile?.roomExtras,
    },
    overload: suggestion,
  }
  return [
    { role: 'system', content: systemPrompt() },
    {
      role: 'user',
      content: `Analyze this capture and give the secondary pass.\n${JSON.stringify(snapshot)}`,
    },
  ]
}

export function askMessages({ question, report, exercise, history }) {
  const prior = (history || []).flatMap((t) => [
    { role: 'user', content: t.q },
    { role: 'assistant', content: t.a },
  ])
  return [
    { role: 'system', content: systemPrompt() },
    {
      role: 'user',
      content: `Context — lift ${exercise?.name || 'unknown'}, form score ${report?.score ?? 'n/a'}, top fault: ${report?.faults?.[0]?.issue || 'none'}.`,
    },
    ...prior.slice(-8),
    { role: 'user', content: question },
  ]
}

export async function streamCoach({ messages, onDelta }) {
  const res = await fetch('/api/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, model: 'deepseek-chat' }),
  })
  if (!res.ok) {
    let detail = ''
    try {
      detail = await res.text()
    } catch {
      detail = res.statusText
    }
    throw new Error(detail || `DeepSeek ${res.status}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  let full = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() || ''
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const data = trimmed.slice(5).trim()
      if (data === '[DONE]') return full
      try {
        const json = JSON.parse(data)
        const piece = json.choices?.[0]?.delta?.content
        if (piece) {
          full += piece
          onDelta?.(piece, full)
        }
      } catch {
        /* ignore keep-alive */
      }
    }
  }
  return full
}

export { buildAiReport }


export function assistantMessages({ question, history, trainingData }) {
  const prior = (history || []).flatMap((turn) => [
    { role: 'user', content: turn.q },
    { role: 'assistant', content: turn.a },
  ])
  const context = trainingData
    ? `The user explicitly chose to attach this saved fitness context. Use it only to answer this conversation. Distinguish missing values from zero.\n${JSON.stringify(trainingData)}`
    : 'The user did not attach saved fitness data. Answer without claiming to know their history.'
  return [
    { role: 'system', content: `${systemPrompt()}\nYou can also answer general fitness and training-program questions. Explain which saved facts support personalized advice.` },
    { role: 'user', content: context },
    ...prior.slice(-8),
    { role: 'user', content: question },
  ]
}
