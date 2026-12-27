let gattDevice = null
let hrCharacteristic = null

function parseHeartRate(dataView) {
  const flags = dataView.getUint8(0)
  return flags & 0x1 ? dataView.getUint16(1, true) : dataView.getUint8(1)
}

export function bluetoothSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.bluetooth?.requestDevice)
}

export async function requestWatchBluetooth() {
  if (!navigator.bluetooth?.requestDevice) {
    return { name: 'FORMA Watch', via: 'code' }
  }
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: ['heart_rate', 'battery_service'],
  })
  gattDevice = device
  return { name: device.name || 'Watch', via: 'bluetooth', device }
}

export async function subscribeHeartRate(onBeat) {
  if (!gattDevice?.gatt) return false
  try {
    const server = await gattDevice.gatt.connect()
    const service = await server.getPrimaryService('heart_rate')
    const char = await service.getCharacteristic('heart_rate_measurement')
    await char.startNotifications()
    const handler = (event) => onBeat(parseHeartRate(event.target.value))
    char.addEventListener('characteristicvaluechanged', handler)
    hrCharacteristic = { char, handler }
    return true
  } catch {
    return false
  }
}

export async function disconnectWatchHardware() {
  try {
    if (hrCharacteristic) {
      hrCharacteristic.char.removeEventListener('characteristicvaluechanged', hrCharacteristic.handler)
      hrCharacteristic = null
    }
    if (gattDevice?.gatt?.connected) gattDevice.gatt.disconnect()
  } catch {
    /* already gone */
  }
  gattDevice = null
}
