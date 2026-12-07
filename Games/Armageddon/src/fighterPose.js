// Consts
import { GRAB_DURATION, SEATED_DROP, clamp } from './island.js'

export const STRIDE_FRAMES = 64
const circle = Math.PI * 2
// Forward reach and height of the boot and knee through one complete running step.
const legKeys = [
  [15, 1, 11, 18], [11, 0, 12, 16], [3, 0, 9, 17], [-6, 0, 3, 18],
  [-15, 1, -3, 18], [-13, 8, 1, 21], [-1, 14, 11, 24], [11, 9, 15, 22]
]

function legAt(frame) {
  const phase = frame % STRIDE_FRAMES * legKeys.length / STRIDE_FRAMES
  const i = Math.floor(phase), t = phase - i
  return legKeys[i].map((a, k) => {
    const b = legKeys[(i + 1) % 8][k]
    const before = legKeys[(i + 7) % 8][k], after = legKeys[(i + 2) % 8][k]
    return a + .5 * t * (b - before + t * (2 * before - 5 * a + 4 * b - after + t * (3 * a - before - 3 * b + after)))
  })
}

export function stridePose(frame) {
  const a = circle * frame / STRIDE_FRAMES
  return { legs: [legAt(frame), legAt(frame + STRIDE_FRAMES / 2)],
    hip: 32 - 1.8 * Math.cos(a * 2), sway: 1.4 * Math.sin(a), lean: 4 + Math.sin(a) * .9 }
}

const strides = Array.from({ length: STRIDE_FRAMES }, (_, frame) => stridePose(frame))

export function animationPose(p, gait, cover) {
  if (p.hp <= 0) return { clip: 'down', frame: 0 }
  if (p.climbing) return { clip: 'climb', frame: Math.floor(p.lift * 48) }
  if (p.idle === 'seated' && !p.heldBy) return { clip: 'seated', frame: 0 }
  if (p.jump) return { clip: 'vault', frame: Math.min(23, Math.floor(p.jump.progress * 24)) }
  if (p.grab) return { clip: 'grab', frame: Math.floor((1 - p.grab.left / GRAB_DURATION) * 31) }
  if (p.prone) return { clip: 'crawl', frame: Math.floor(gait) % STRIDE_FRAMES }
  if (cover > .1) return { clip: 'cover', frame: Math.round(cover * 15) }
  if (p.moving) return { clip: 'stride', frame: Math.floor(gait) % STRIDE_FRAMES }
  return { clip: 'idle', frame: 0 }
}

export function reloadPose(p) {
  const duration = p.weapon === 'pistol' ? .8 : 1.15
  return p.reloadTime > 0 ? Math.sin(Math.PI * clamp(1 - p.reloadTime / duration, 0, 1)) : 0
}

export function stepMotion(previous, p, dt) {
  const m = previous || { x: p.x, y: p.y, travel: p.angle, gait: 0, cover: 0 }
  const dx = p.x - m.x, dy = p.y - m.y, distance = Math.hypot(dx, dy)
  if (p.moving && distance > .001) {
    m.travel = Math.atan2(dy, dx)
    m.gait = (m.gait + Math.min(22, distance) * STRIDE_FRAMES / 84.8) % STRIDE_FRAMES
  }
  m.x = p.x; m.y = p.y
  m.cover += ((p.cover ? 1 : 0) - m.cover) * (1 - Math.exp(-dt * 18))
  return m
}

// Each painted row runs from front to back through right profile. Left views use its mirror.
export function torsoView(angle) {
  const column = Math.round(Math.acos(clamp(Math.sin(angle), -1, 1)) / (Math.PI / 4))
  return { column, mirror: column > 0 && column < 4 && Math.cos(angle) < 0 ? -1 : 1 }
}

export function fieldPose(p, gait, cover, time) {
  const { clip, frame } = animationPose(p, gait, cover)
  const breath = Math.sin(time * 2.8 + (p.index || 0)) * .65
  const pose = { clip, legs: [[8, 0, 6, 17], [-8, 0, -2, 17]], hip: 32 + breath,
    waist: 0, sway: 0, lean: 2, chest: 30, head: 21, headLean: 0, spread: 1 }
  if (clip === 'stride') Object.assign(pose, strides[frame])
  if (clip === 'seated') {
    pose.hip -= SEATED_DROP
    pose.lean = 4
    pose.legs = [[16, 0, 15, 17], [9, 0, 12, 16]]
  }
  if (clip === 'climb') {
    const rung = Math.sin(p.lift * Math.PI * 8)
    pose.legs = [[3, 5 + 5*rung, 8, 18 + 5*rung], [3, 5 - 5*rung, 8, 18 - 5*rung]]
  }
  if (clip === 'cover') {
    pose.hip -= 12 * cover; pose.chest -= 4 * cover; pose.lean += 6 * cover
    pose.legs = [[10, 0, 7 + 11 * cover, 17], [-9, 0, 3 + 9 * cover, 12]]
  }
  if (clip === 'vault') {
    const tuck = Math.sin(Math.PI * p.jump.progress)
    pose.legs = [[8 + 5*tuck, 18*tuck, 9 + 12*tuck, 18 + 5*tuck], [-8 - 7*tuck, 11*tuck, 2 + 5*tuck, 14]]
    pose.lean += 9 * tuck; pose.chest -= 5 * tuck
  }
  if (clip === 'crawl') {
    const reach = p.moving ? Math.sin(frame / STRIDE_FRAMES * circle) : 0
    pose.hip = 6; pose.waist = -8; pose.lean = 24; pose.chest = 16; pose.head = 13; pose.headLean = 3
    pose.legs = [[-31+reach*5, 1, -20+reach*6, 3], [-31-reach*5, 1, -20-reach*6, 3]]
    pose.spread = 1.5
  }
  if (clip === 'grab') {
    const reach = Math.sin(frame * Math.PI / 31)
    pose.lean += 11 * reach; pose.hip -= 5 * reach
  }
  const fall = clip === 'down' ? 1 : clamp(((p.heldProgress || 0) - .42) / .58, 0, 1)
  if (fall) {
    pose.hip -= 25 * fall; pose.lean -= 30 * fall; pose.chest *= 1 - .92 * fall
    pose.head *= 1 - .56 * fall; pose.headLean = -10 * fall
    pose.legs = [[8+17*fall, 0, 6+12*fall, 17-11*fall], [-8+28*fall, 0, -2+13*fall, 17-10*fall]]
  }
  return pose
}

// The flight figure's origin is the hip on the sill, including the first airborne frame.
export function flightPose(seat, time, progress) {
  const sway = Math.sin(time * 3.1 + seat * 1.8), tuck = Math.sin(progress * Math.PI)
  return {
    hip: 0, waist: 0, sway: 0, lean: 1 + tuck * 4, chest: 28, head: 21, headLean: 0, spread: 1.12,
    bootDrift: (2.1 + sway*1.9) * (1-progress),
    legs: [-1, 1].map(side => [
      13 + side*sway*2 + tuck*side*7 - progress*11, -19 - progress*11 + tuck*7,
      15 + tuck*4 - progress*8, -1 - progress*15
    ])
  }
}
