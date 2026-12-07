// Consts
import { clamp } from './island.js'

function between(a, b, t) { return a + (b - a) * t }

function positions(oldList, list, t, local) {
  return list.map(body => {
    if (body.id === local?.id) return local
    const old = oldList.find(p => p.id === body.id)
    if (!old) return body
    const turn = Math.atan2(Math.sin(body.angle - old.angle), Math.cos(body.angle - old.angle))
    const next = { ...body, x: between(old.x, body.x, t), y: between(old.y, body.y, t), angle: old.angle + turn * t }
    if (old.lift !== body.lift) next.lift = between(old.lift || 0, body.lift || 0, t)
    if (old.jump && body.jump) next.jump = { ...body.jump, progress: between(old.jump.progress, body.jump.progress, t) }
    if (old.grab && body.grab && old.grab.target === body.grab.target) {
      next.grab = { ...body.grab, left: between(old.grab.left, body.grab.left, t) }
    }
    if (old.swing > 0 && body.swing <= old.swing) next.swing = between(old.swing, body.swing, t)
    return next
  })
}

export default function smoothFrame(previous, current, elapsed, local) {
  if (!previous || previous.tick >= current.tick || current.phase === 'won' || current.phase === 'lost') {
    return local ? { ...current, players: current.players.map(p => p.id === local.id ? local : p) } : current
  }
  const span = current.time - previous.time
  const t = clamp(elapsed / span, 0, 1)
  return { ...current, time: between(previous.time, current.time, t),
    players: positions(previous.players, current.players, t, local), enemies: positions(previous.enemies, current.enemies, t) }
}
