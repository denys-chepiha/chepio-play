// Consts
import { COVERS, COVER_HEIGHTS, DECK_HEIGHT, FIELD, WATCHTOWERS, clamp, distance, ladderFoot } from './island.js'

export const BODY = 13

export function freeAt(x, y, radius = BODY) {
  if (x < FIELD.left || x > FIELD.right || y < FIELD.top || y > FIELD.bottom) return false
  return COVERS.every(r => x + radius <= r.x || x - radius >= r.x + r.w || y + radius <= r.y || y - radius >= r.y + r.h)
}

export function walk(body, dx, dy) {
  if (freeAt(body.x + dx, body.y)) body.x += dx
  if (freeAt(body.x, body.y + dy)) body.y += dy
}

export function nearCover(body, reach = 63) {
  let best = null
  for (const [index, r] of COVERS.entries()) {
    if (r.kind === 'wire') continue
    const x = clamp(body.x, r.x, r.x + r.w)
    const y = clamp(body.y, r.y, r.y + r.h)
    const dx = body.x - x, dy = body.y - y
    const gap = Math.hypot(dx, dy)
    if (gap > reach || (best && best.gap <= gap)) continue
    const nx = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0
    const ny = nx ? 0 : Math.sign(dy)
    const anchorX = x + nx * (BODY + 1), anchorY = y + ny * (BODY + 1)
    if (freeAt(anchorX, anchorY)) best = { index, nx, ny, x: anchorX, y: anchorY, gap }
  }
  return best
}

export function nearLadder(body) {
  return WATCHTOWERS.find(tower => body.y >= tower.y + tower.h + BODY - 1 && distance(body, ladderFoot(tower)) <= 43)
}

// Slab intersection with an axis-aligned rectangle, in world units along a unit ray.
export function rayBox(x, y, dx, dy, box) {
  let entry = 0, exit = Infinity
  for (const [origin, direction, min, max] of [[x, dx, box.x, box.x + box.w], [y, dy, box.y, box.y + box.h]]) {
    if (Math.abs(direction) < 0.00001) {
      if (origin < min || origin > max) return Infinity
      continue
    }
    const a = (min - origin) / direction, b = (max - origin) / direction
    entry = Math.max(entry, Math.min(a, b))
    exit = Math.min(exit, Math.max(a, b))
    if (entry > exit) return Infinity
  }
  return entry
}

function firstBarrier(origin, dx, dy, reach, target, ignoreCover) {
  let length = reach, coverIndex = -1
  COVERS.forEach((box, i) => {
    if (box.kind === 'wire' || i === ignoreCover) return
    if ((origin.lift && box === WATCHTOWERS[origin.tower]) || (target?.lift && box === WATCHTOWERS[target.tower])) return
    let hit = rayBox(origin.x, origin.y, dx, dy, box)
    if (hit >= length) return
    if (origin.lift || target?.lift) {
      const start = origin.lift || 0, end = target ? target.lift || 0 : start
      const top = COVER_HEIGHTS[box.kind], slope = DECK_HEIGHT * (end - start) / reach
      const muzzle = 32 + DECK_HEIGHT * start
      if (muzzle + slope * hit > top) {
        if (slope >= 0) return
        // A descending shot can enter above a wall and then meet its roof.
        hit = (top - muzzle) / slope
        if (hit >= length || origin.x + dx*hit < box.x || origin.x + dx*hit > box.x+box.w ||
          origin.y + dy*hit < box.y || origin.y + dy*hit > box.y+box.h) return
      }
    }
    length = hit
    coverIndex = i
  })
  return { length, coverIndex }
}

export function clearPath(a, b, ignoreCover = -1) {
  const d = distance(a, b)
  return d < .001 || firstBarrier(a, (b.x-a.x)/d, (b.y-a.y)/d, d, b, ignoreCover).coverIndex < 0
}

export function firstHit(origin, angle, reach, bodies, ignoreCover = -1) {
  const dx = Math.cos(angle), dy = Math.sin(angle)
  let length = reach, target = null
  for (const body of bodies) {
    if (body.hp <= 0 || body.jump) continue
    const ox = body.x - origin.x, oy = body.y - origin.y
    const along = ox * dx + oy * dy, across = ox * dy - oy * dx
    const radius = body.fighter ? 15 : 21
    if (along < 0 || Math.abs(across) > radius) continue
    const hit = Math.max(0, along - Math.sqrt(radius * radius - across * across))
    if (hit < length) { length = hit; target = body }
  }
  const barrier = firstBarrier(origin, dx, dy, length, target, ignoreCover)
  const lift = origin.lift || 0
  const endLift = target ? target.lift || 0 : lift
  const contactLift = length ? lift + (endLift - lift) * barrier.length / length : endLift
  if (barrier.coverIndex >= 0) target = null
  return { x: origin.x + dx * barrier.length, y: origin.y + dy * barrier.length, target,
    surface: target ? 'hit' : barrier.coverIndex >= 0 ? 'metal' : 'sand', coverIndex: barrier.coverIndex, lift: contactLift }
}
