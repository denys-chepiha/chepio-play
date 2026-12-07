// Domain
import { BODY, firstHit, freeAt, nearCover, rayBox, walk } from './geometry.js'
// Consts
import { BRIEFING_DURATION, COVERS, FIGHTERS, GRAB_DURATION, LANDING_DURATION, LOADOUT, RELAY, STEP, WEAPONS, clamp, distance, landingClock } from './island.js'

export const neutralInput = () => ({ mx: 0, my: 0, angle: 0, reach: 610, fire: false, cover: false, jump: false, skill: false, reload: false, swap: false, equip: null, crawl: false })

function wave(sector, size) {
  const locations = sector === 1
    ? [[497, 290], [584, 514], [767, 295], [747, 645], [848, 347]]
    : [[1082, 504], [1194, 277], [1456, 481], [1380, 620], [1501, 202], [1170, 511]]
  const count = (sector === 1 ? 2 : 3) + size - 1
  return locations.slice(0, count).map(([x, y], i) => ({
    id: 'guard' + sector + i, x, y, hp: 61, maxHp: 61, angle: Math.PI,
    fireTime: 1.15 + i * .48, charge: 0, stun: 0, flash: 0, muzzle: 0, index: i
  }))
}

export function createMission(roster, landing = false, briefing = false) {
  const players = roster.map(({ id, fighter }, i) => ({
    id, fighter, x: 254 - (i > 1 ? 37 : 0), y: [402, 464, 366, 504][i], angle: 0,
    hp: FIGHTERS[fighter].hp, weapon: 'rifle', gun: 'rifle', prone: false, swing: 0, grab: null, gearTime: 0, ammo: WEAPONS.rifle.capacity, spareAmmo: WEAPONS.pistol.capacity,
    cover: null, jump: null, moving: false,
    fireTime: 0, reloadTime: 0, skillTime: 0, boost: 0, shield: 0, flash: 0, rest: 0, revive: 0, jumpTime: 0
  }))
  return {
    phase: landing ? 'landing' : 'beach', briefing: landing && briefing, time: 0, startedAt: 0, tick: 0, relay: 0, kills: 0, shots: 0,
    players, enemies: wave(1, players.length), pulses: [], events: [], sequence: 0
  }
}

function effect(state, kind, x, y, owner = '', shot) {
  const event = { id: ++state.sequence, kind, x, y, owner, at: state.time }
  if (shot) Object.assign(event, { fromX: shot.x, fromY: shot.y, quiet: shot.weapon === 'pistol', low: Boolean(shot.prone), facing: shot.angle })
  state.events.push(event)
  return event
}

function attach(p) {
  if (p.cover) { p.cover = null; return }
  const side = nearCover(p)
  if (!side) return
  p.x = side.x
  p.y = side.y
  p.cover = { index: side.index, nx: side.nx, ny: side.ny }
}

function jump(p, input) {
  if (p.jumpTime > 0) return
  const side = p.cover || nearCover(p, 32)
  const box = side && COVERS[side.index]
  let x = p.x, y = p.y, crossed = -1
  if (box?.low) {
    if (side.nx) x = side.nx === -1 ? box.x + box.w + BODY + 3 : box.x - BODY - 3
    else y = side.ny === -1 ? box.y + box.h + BODY + 3 : box.y - BODY - 3
    crossed = side.index
  } else {
    const moving = Math.hypot(input.mx, input.my) > .15
    const angle = moving ? Math.atan2(input.my, input.mx) : p.angle
    x += Math.cos(angle) * 65
    y += Math.sin(angle) * 65
  }
  const length = Math.hypot(x - p.x, y - p.y)
  if (!freeAt(x, y) || COVERS.some((r, i) => i !== crossed && rayBox(p.x, p.y, (x - p.x) / length, (y - p.y) / length,
    { x: r.x - BODY, y: r.y - BODY, w: r.w + BODY * 2, h: r.h + BODY * 2 }) < length)) {
    x = p.x
    y = p.y
  }
  p.cover = null
  p.prone = false
  p.jump = { fromX: p.x, fromY: p.y, x, y, progress: 0 }
  p.jumpTime = .85
}

function useSkill(state, p) {
  if (p.skillTime > 0) return
  p.skillTime = FIGHTERS[p.fighter].cooldown
  if (p.fighter === 'amber') p.boost = 4
  if (p.fighter === 'reef') p.shield = 4
  if (!state) return
  const allies = state.players.filter(ally => distance(ally, p) <= 210)
  if (p.fighter === 'reef') for (const ally of allies) if (ally.hp > 0) ally.shield = 4
  if (p.fighter === 'spark') for (const enemy of state.enemies) {
    if (distance(enemy, p) > 305) continue
    enemy.stun = 3
    enemy.charge = 0
    effect(state, 'stun', enemy.x, enemy.y, p.id)
  }
  if (p.fighter === 'pulse') for (const ally of allies) {
    ally.hp = Math.min(FIGHTERS[ally.fighter].hp, ally.hp + 48)
    ally.revive = 0
  }
  effect(state, 'skill', p.x, p.y, p.id)
}

function equip(p, choice) {
  if (!LOADOUT.includes(choice) || choice === p.weapon) return
  const last = p.gun || (p.weapon === 'pistol' ? 'pistol' : 'rifle')
  if (WEAPONS[choice].capacity && choice !== last) {
    const next = p.spareAmmo ?? WEAPONS[choice].capacity
    p.spareAmmo = p.ammo
    p.ammo = next
  }
  p.gun = WEAPONS[choice].capacity ? choice : last
  p.weapon = choice
  p.reloadTime = WEAPONS[choice].capacity && !p.ammo ? WEAPONS[choice].reload : 0
  p.flash = 0
}

function lowCover(p) {
  return p.cover && COVERS[p.cover.index]?.low && !p.prone ? p.cover.index : -1
}

function clearPath(a, b, ignore = -1) {
  const d = distance(a, b)
  return d < .001 || COVERS.every((r,i) => i === ignore || rayBox(a.x, a.y, (b.x - a.x) / d, (b.y - a.y) / d, r) >= d)
}

export function knifeContact(p, enemies) {
  const guard = firstHit(p, p.angle, 37, enemies).target
  if (!guard || guard.heldBy) return null
  const gap = distance(p, guard)
  if (gap >= 44 || !clearPath(p, guard)) return null
  const facing = (p.x - guard.x) * Math.cos(guard.angle) + (p.y - guard.y) * Math.sin(guard.angle)
  return { guard, behind: facing < -gap * .32 }
}

function strike(state, p) {
  p.swing = WEAPONS.knife.interval
  p.fireTime = p.swing
  if (!state) return
  const contact = knifeContact(p, state.enemies)
  if (contact) {
    const hit = contact.guard
    if (contact.behind) {
      p.grab = { target: hit.id, left: GRAB_DURATION }
      p.angle = Math.atan2(hit.y - p.y, hit.x - p.x)
      p.prone = false
      p.cover = null
      hit.heldBy = p.id
      hit.charge = 0
      effect(state, 'grab', hit.x, hit.y, p.id)
      return
    }
    hit.hp = Math.max(0, hit.hp - 32)
    hit.flash = .16
    if (!hit.hp) state.kills++
  }
  effect(state, 'swipe', p.x, p.y, p.id)
}

function throwPulse(state, p, reach) {
  if (p.gearTime > 0) return
  p.gearTime = WEAPONS.pulse.cooldown
  p.swing = .38
  if (!state) return
  const range = clamp(reach, 28, 230)
  state.pulses.push({ id: ++state.sequence, owner: p.id, at: state.time, fromX: p.x, fromY: p.y,
    x: p.x + Math.cos(p.angle) * range, y: p.y + Math.sin(p.angle) * range })
}

function resolvePulses(state) {
  state.pulses = state.pulses.filter(pulse => {
    if (state.time - pulse.at < WEAPONS.pulse.duration) return true
    for (const guard of state.enemies) if (guard.hp > 0 && distance(pulse, guard) < WEAPONS.pulse.radius) {
      guard.stun = Math.max(guard.stun, 2.4)
      guard.charge = 0
    }
    effect(state, 'pulse', pulse.x, pulse.y, pulse.owner)
    return false
  })
}

function advanceGrab(p, state, dt) {
  const grab = p.grab
  const guard = state?.enemies.find(e => e.id === grab.target)
  if (state && (!guard?.hp || guard.heldBy !== p.id)) { p.grab = null; return }
  // Replace the record so replayed prediction never mutates a buffered snapshot.
  const left = Math.max(0, grab.left - dt)
  p.grab = left > 0 ? { ...grab, left } : null
  if (!p.grab && guard) {
    guard.hp = 0
    guard.heldBy = null
    state.kills++
    effect(state, 'down', guard.x, guard.y, p.id).angle = guard.angle
  }
}

function fire(state, p, reach) {
  const gun = WEAPONS[p.weapon] || WEAPONS.rifle
  p.ammo--
  p.fireTime = gun.interval * (p.boost ? .5 : 1)
  p.flash = p.weapon === 'pistol' ? .09 : .16
  if (!p.ammo) p.reloadTime = gun.reload
  if (!state) return
  const hit = firstHit(p, p.angle, reach, state.enemies, lowCover(p))
  state.shots++
  if (hit.target) {
    hit.target.hp = Math.max(0, hit.target.hp - gun.damage)
    hit.target.flash = .19
    if (!hit.target.hp) { state.kills++; effect(state, 'break', hit.target.x, hit.target.y) }
  }
  effect(state, hit.surface, hit.x, hit.y, p.id, p)
}

// A guest advances its own pose and equipment. Only a mission resolves health and world effects.
export function stepFighter(p, input, dt, state) {
  p.moving = false
  if (p.hp <= 0) {
    p.grab = null
    if (!state) return
    if (state.players.some(ally => ally.hp > 0 && distance(p, ally) < 66)) p.revive += dt
    else p.revive = 0
    if (p.revive >= 2) { p.hp = 42; p.shield = 2; p.revive = 0 }
    return
  }
  for (const key of ['fireTime', 'skillTime', 'flash', 'boost', 'shield', 'jumpTime', 'gearTime', 'swing']) p[key] = Math.max(0, (p[key] || 0) - dt)
  if (state) {
    p.rest += dt
    if (p.rest > 5) p.hp = Math.min(FIGHTERS[p.fighter].hp, p.hp + dt * 5)
  }
  if (p.grab) { advanceGrab(p, state, dt); return }
  if (input.equip || input.swap) equip(p, input.equip || ((p.gun || p.weapon) === 'pistol' ? 'rifle' : 'pistol'))
  if (input.crawl && !p.jump) { p.prone = !p.prone; p.cover = null }
  const gun = WEAPONS[p.weapon] || WEAPONS.rifle
  if (p.reloadTime > 0) {
    p.reloadTime = Math.max(0, p.reloadTime - dt)
    if (!p.reloadTime) p.ammo = gun.capacity
  }
  p.angle = input.angle
  if (input.skill) useSkill(state, p)
  if (!p.jump && input.cover) { p.prone = false; attach(p) }
  if (!p.jump && input.jump) jump(p, input)
  if (p.jump) {
    const j = p.jump
    j.progress = Math.min(1, j.progress + dt / .43)
    p.x = j.fromX + (j.x - j.fromX) * j.progress
    p.y = j.fromY + (j.y - j.fromY) * j.progress
    if (j.progress === 1) p.jump = null
    return
  }
  let dx = input.mx, dy = input.my
  const length = Math.max(1, Math.hypot(dx, dy))
  const speed = FIGHTERS[p.fighter].speed * (p.prone ? .46 : 1) * dt / length * (p.boost ? 1.42 : 1)
  const oldX = p.x, oldY = p.y
  if (p.cover) {
    const box = COVERS[p.cover.index]
    if (p.cover.nx) p.y = clamp(p.y + dy * speed * .7, box.y, box.y + box.h)
    else p.x = clamp(p.x + dx * speed * .7, box.x, box.x + box.w)
  } else walk(p, dx * speed, dy * speed)
  p.moving = Math.hypot(p.x - oldX, p.y - oldY) > .001
  if (input.reload && p.ammo < gun.capacity && !p.reloadTime) p.reloadTime = gun.reload
  if (!input.fire || p.fireTime || p.reloadTime) return
  if (p.weapon === 'knife') strike(state, p)
  else if (p.weapon === 'pulse') throwPulse(state, p, input.reach)
  else if (p.ammo > 0) fire(state, p, input.reach)
}

function advanceGuard(state, guard, alive, dt) {
  guard.flash = Math.max(0, guard.flash - dt)
  guard.muzzle = Math.max(0, (guard.muzzle || 0) - dt)
  if (guard.heldBy) {
    if (alive.some(p => p.id === guard.heldBy && p.grab?.target === guard.id)) return
    guard.heldBy = null
  }
  if (guard.stun > 0) { guard.stun = Math.max(0, guard.stun - dt); return }
  const visible = alive.filter(p => {
    const d = distance(p, guard)
    if (d > 420 || !clearPath(guard, p, p.flash > 0 ? lowCover(p) : -1)) return false
    const facing = (p.x - guard.x) * Math.cos(guard.angle) + (p.y - guard.y) * Math.sin(guard.angle)
    return p.flash > 0 || !p.prone && p.weapon !== 'knife' || facing > -d * .12
  })
  const target = visible.reduce((near, p) => !near || distance(p, guard) < distance(near, guard) ? p : near, null)
  if (!target) { guard.charge = 0; return }
  if (guard.charge > 0) {
    guard.charge = Math.max(0, guard.charge - dt)
    if (guard.charge > 0) return
    const exposed = target.flash > 0 ? lowCover(target) : -1
    guard.muzzle = .12
    const hit = firstHit(guard, guard.angle, 455, alive, exposed)
    if (hit.target && !hit.target.shield) {
      hit.target.hp = Math.max(0, hit.target.hp - 10)
      hit.target.rest = 0
      if (!hit.target.hp) { hit.target.cover = null; hit.target.jump = null }
    }
    effect(state, hit.surface, hit.x, hit.y, guard.id, guard)
    guard.fireTime = 1.65 + guard.index * .18
    return
  }
  guard.angle = Math.atan2(target.y - guard.y, target.x - guard.x)
  guard.fireTime = Math.max(0, guard.fireTime - dt)
  if (!guard.fireTime) guard.charge = .54
}

export function skipBriefing(state) {
  if (state.phase === 'landing' && landingClock(state) < 0) state.time = BRIEFING_DURATION
}

export function finishLanding(state) {
  if (state.phase !== 'landing') return
  state.phase = 'beach'
  state.startedAt = state.time
}

export function stepMission(state, inputs, dt = STEP) {
  if (state.phase === 'won' || state.phase === 'lost') return
  state.time += dt
  state.tick++
  if (state.phase === 'landing') {
    if (landingClock(state) >= LANDING_DURATION) finishLanding(state)
    return
  }
  state.events = state.events.filter(event => state.time - event.at < .55)
  for (const p of state.players) stepFighter(p, inputs[p.id] || { ...neutralInput(), angle: p.angle }, dt, state)
  resolvePulses(state)
  const alive = state.players.filter(p => p.hp > 0)
  if (!alive.length) { state.phase = 'lost'; return }
  state.enemies = state.enemies.filter(e => e.hp > 0)
  for (const guard of state.enemies) advanceGuard(state, guard, alive, dt)
  if (state.players.every(p => p.hp <= 0)) { state.phase = 'lost'; return }
  if (state.phase === 'beach' && !state.enemies.length) {
    state.phase = 'station'
    state.enemies = wave(2, state.players.length)
  } else if (state.phase === 'station' && !state.enemies.length) state.phase = 'relay'
  if (state.phase === 'relay') {
    const onSite = state.players.some(p => p.hp > 0 && distance(p, RELAY) <= RELAY.radius)
    state.relay = clamp(state.relay + (onSite ? dt : -dt) / 2, 0, 1)
    if (state.relay >= 1) state.phase = 'won'
  }
}
