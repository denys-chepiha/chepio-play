// Consts
import { COVERS, FIELD, clamp } from './island.js'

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

export function firstHit(origin, angle, reach, bodies, ignoreCover = -1) {
  const dx = Math.cos(angle), dy = Math.sin(angle)
  let length = reach, target = null, surface = 'sand'
  COVERS.forEach((box, i) => {
    if (i === ignoreCover) return
    const hit = rayBox(origin.x, origin.y, dx, dy, box)
    if (hit < length) { length = hit; surface = 'metal' }
  })
  for (const body of bodies) {
    if (body.hp <= 0 || body.jump) continue
    const ox = body.x - origin.x, oy = body.y - origin.y
    const along = ox * dx + oy * dy, across = ox * dy - oy * dx
    const radius = body.fighter ? 15 : 21
    if (along < 0 || Math.abs(across) > radius) continue
    const hit = Math.max(0, along - Math.sqrt(radius * radius - across * across))
    if (hit < length) { length = hit; target = body; surface = 'hit' }
  }
  return { x: origin.x + dx * length, y: origin.y + dy * length, target, surface }
}
