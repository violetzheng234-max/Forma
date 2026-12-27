import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import { analyzePose } from './biomechanics'

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm'
const MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task'

let landmarkerPromise = null
let runningMode = 'VIDEO'
let lastTs = 0
let smoothImage = null
let smoothWorld = null

async function create(delegate) {
  const vision = await FilesetResolver.forVisionTasks(WASM)
  return PoseLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL, delegate },
    runningMode,
    numPoses: 1,
    minPoseDetectionConfidence: 0.55,
    minPosePresenceConfidence: 0.55,
    minTrackingConfidence: 0.55,
  })
}

export function getPoseLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = create('GPU').catch(() => create('CPU'))
  }
  return landmarkerPromise
}

export async function ensureMode(mode) {
  const landmarker = await getPoseLandmarker()
  if (runningMode !== mode) {
    runningMode = mode
    lastTs = 0
    smoothImage = null
    smoothWorld = null
    await landmarker.setOptions({ runningMode: mode })
  }
  return landmarker
}

export async function detectVideo(video, timestamp) {
  const landmarker = await ensureMode('VIDEO')
  const ts = Math.max(Math.floor(timestamp), lastTs + 1)
  lastTs = ts
  return landmarker.detectForVideo(video, ts)
}

export async function detectImage(image) {
  const landmarker = await ensureMode('IMAGE')
  smoothImage = null
  smoothWorld = null
  return landmarker.detect(image)
}

export function landmarksFrom(result) {
  return result?.landmarks?.[0] || null
}

export function lastSmoothedLandmarks() {
  return smoothImage
}

function blendLandmarks(prev, next, base = 0.18) {
  if (!next) return prev
  if (!prev || prev.length !== next.length) return next.map((p) => ({ ...p }))
  return next.map((p, i) => {
    const q = prev[i]
    if (!q) return { ...p }
    const vis = p.visibility ?? 1
    if (vis < 0.32) {
      return { ...q, visibility: Math.max(q.visibility ?? 0, vis) }
    }
    const speed = Math.hypot(p.x - q.x, p.y - q.y)
    const a = Math.min(0.42, base + speed * 5)
    return {
      ...p,
      x: q.x * (1 - a) + p.x * a,
      y: q.y * (1 - a) + p.y * a,
      z: (q.z ?? 0) * (1 - a) + (p.z ?? 0) * a,
      visibility: vis,
    }
  })
}

export function reportFrom(result, exercise) {
  const rawImage = landmarksFrom(result)
  if (!rawImage) return null
  smoothImage = blendLandmarks(smoothImage, rawImage)
  const rawWorld = result?.worldLandmarks?.[0] || null
  if (rawWorld) smoothWorld = blendLandmarks(smoothWorld, rawWorld, 0.16)
  return analyzePose(smoothImage, exercise, smoothWorld)
}

export async function detectVideoFile(videoEl, exercise, onProgress) {
  await ensureMode('VIDEO')
  smoothImage = null
  smoothWorld = null
  const duration = videoEl.duration || 0
  const samples = Math.min(24, Math.max(8, Math.floor(duration * 2)))
  const reports = []
  for (let i = 0; i < samples; i++) {
    const t = (duration * i) / Math.max(1, samples - 1)
    await seek(videoEl, t)
    const result = await detectVideo(videoEl, t * 1000 + i)
    const report = reportFrom(result, exercise)
    if (report) reports.push({ t, report, landmarks: landmarksFrom(result) })
    onProgress?.((i + 1) / samples)
  }
  if (!reports.length) return null
  const avgScore = Math.round(reports.reduce((s, r) => s + r.report.score, 0) / reports.length)
  const worst = reports.slice().sort((a, b) => a.report.score - b.report.score)[0]
  return {
    averageScore: avgScore,
    worst,
    samples: reports,
    report: { ...worst.report, score: avgScore, grade: undefined },
  }
}

function seek(video, time) {
  return new Promise((resolve) => {
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked)
      resolve()
    }
    video.addEventListener('seeked', onSeeked)
    video.currentTime = Math.min(time, Math.max(0, (video.duration || 1) - 0.05))
  })
}
