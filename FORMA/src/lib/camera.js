const VIRTUAL_CAMERA = /todesk|obs|manycam|snap camera|virtual|ndi|droidcam|iriun|epoccam|mmhmm/i

export function cameraBlockedReason() {
  if (typeof navigator === 'undefined') return 'Camera is not available in this browser.'
  const ua = navigator.userAgent || ''
  if (/MicroMessenger|QQ\/|Weibo|FBAN|FBAV|Instagram|Line\//i.test(ua)) {
    return 'This in-app browser cannot open the camera. Open the link in Safari or Chrome.'
  }
  if (!window.isSecureContext) {
    return 'Camera only works on a secure link. Open the https address.'
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return 'This browser cannot open the camera. Use Safari or Chrome.'
  }
  return ''
}

function isVirtual(label = '') {
  return VIRTUAL_CAMERA.test(label)
}

async function requestStream(constraints) {
  return navigator.mediaDevices.getUserMedia(constraints)
}

async function requestWithFallback(deviceId) {
  const attempts = []
  if (deviceId) {
    attempts.push({ video: { deviceId: { exact: deviceId } }, audio: false })
  }
  attempts.push(
    {
      video: {
        facingMode: { ideal: 'user' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    },
    { video: { facingMode: 'user' }, audio: false },
    { video: { facingMode: 'environment' }, audio: false },
    { video: true, audio: false },
  )

  let lastError
  for (const constraints of attempts) {
    try {
      return await requestStream(constraints)
    } catch (error) {
      lastError = error
      if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') throw error
    }
  }
  throw lastError
}

export async function openLocalCamera(deviceId = '') {
  const blocked = cameraBlockedReason()
  if (blocked) {
    const error = new Error(blocked)
    error.name = 'SecurityError'
    throw error
  }

  let stream = await requestWithFallback(deviceId)
  if (deviceId) return stream

  const cameras = await listCameras()
  const activeId = stream.getVideoTracks()[0]?.getSettings?.().deviceId
  const active = cameras.find((device) => device.deviceId === activeId)
  if (active && isVirtual(active.label)) {
    const real = cameras.find((device) => device.deviceId && device.deviceId !== activeId && !isVirtual(device.label))
    if (real) {
      stream.getTracks().forEach((track) => track.stop())
      stream = await requestWithFallback(real.deviceId)
    }
  }
  return stream
}

export async function listCameras() {
  if (!navigator.mediaDevices?.enumerateDevices) return []
  const devices = await navigator.mediaDevices.enumerateDevices()
  return devices.filter((device) => device.kind === 'videoinput')
}

export async function playCamera(video, stream) {
  video.muted = true
  video.defaultMuted = true
  video.playsInline = true
  video.setAttribute('playsinline', 'true')
  video.setAttribute('webkit-playsinline', 'true')
  video.srcObject = stream
  await video.play()
}
