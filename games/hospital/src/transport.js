// Transport time is measured by the shift clock so pausing also freezes every journey.
export function makeTransport(kind, patient) {
  const phases = []
  let end = 0
  const add = (name, seconds, floor) => {
    phases.push({ name, floor, start: end, end: end + seconds })
    end += seconds
  }
  const inbound = kind === 'admission'
  const origin = inbound ? 0 : patient.floor
  const destination = inbound ? patient.floor : 0
  if (inbound) {
    add('ambulance-in', 2.8, 0)
    add('unload', 2.5, 0)
  } else add('from-bed', 1.8, origin)
  const liftStart = end
  add('origin-hall', 2.2, origin)
  if (origin !== destination) {
    add('board', 2.2, origin)
    add('ride', 1.2 + Math.abs(destination - origin) * .52, origin)
    add('unboard', 2.0, destination)
  }
  const liftEnd = end
  if (origin !== destination) add('destination-hall', 2.1, destination)
  if (inbound) add('to-bed', 1.9, destination)
  else {
    add('ambulance-in', 2.8, 0)
    add('load', 2.6, 0)
    add('depart', 2.7, 0)
  }
  return { kind, patient, origin, destination, phases, duration: end, age: 0,
    liftStart: origin === destination ? Infinity : liftStart, liftEnd, cabinFrom: null }
}

export function transportPhase(run) {
  const phase = run.phases.find(item => run.age < item.end) || run.phases.at(-1)
  return { ...phase, progress: Math.max(0, Math.min(1, (run.age - phase.start) / (phase.end - phase.start))) }
}

export const ease = value => value * value * (3 - 2 * value)
export const between = (start, end, amount) => start + (end - start) * amount
export const portion = (value, start, end) => Math.max(0, Math.min(1, (value - start) / (end - start)))

export function playerLift(journey) {
  const elapsed = journey.duration - journey.left
  if (elapsed < journey.call) {
    return { floor: between(journey.cabinFrom, journey.origin, ease(elapsed / journey.call)), doors: 0 }
  }
  const afterCall = elapsed - journey.call
  if (afterCall < 1) return { floor: journey.origin, doors: opening(afterCall), boarding: true }
  const moving = afterCall - 1
  if (moving < journey.ride) return { floor: between(journey.origin, journey.target, ease(moving / journey.ride)), doors: 0 }
  return { floor: journey.target, doors: opening(moving - journey.ride) }
}

export function opening(progress) {
  return Math.min(ease(portion(progress, 0, .23)), 1 - ease(portion(progress, .8, 1)))
}

export function liftPosition(shift, phase) {
  if (shift.journey?.mode === 'lift') return playerLift(shift.journey)
  const run = shift.transport
  if (!run || !phase || !shift.busy) return { floor: shift.liftFloor, doors: 0 }
  switch (phase.name) {
    case 'origin-hall': return { floor: between(run.cabinFrom ?? shift.liftFloor, run.origin, ease(phase.progress)), doors: 0 }
    case 'board': case 'unboard': return { floor: phase.floor, doors: opening(phase.progress) }
    case 'ride': return { floor: between(run.origin, run.destination, ease(phase.progress)), doors: 0 }
    default: return { floor: shift.liftFloor, doors: 0 }
  }
}
