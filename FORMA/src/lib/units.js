export function loadUnit(units) {
  return units === 'lb' ? 'lb' : 'kg'
}

export function toDisplayLoad(kg, units) {
  const n = Number(kg) || 0
  if (units === 'lb') return Math.round(n * 2.20462)
  return Math.round(n)
}

export function formatLoad(kg, units) {
  return `${toDisplayLoad(kg, units)} ${loadUnit(units)}`
}

export function fromDisplayLoad(value, units) {
  const n = Number(value) || 0
  if (units === 'lb') return +(n / 2.20462).toFixed(2)
  return n
}
