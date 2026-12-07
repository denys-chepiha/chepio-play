// Components
import { drawSoldier, guardFallRig, polygon, soldierRig } from './fighterAnimation.js'
import { nearBranches } from './jungleScenery.js'
import { landingFilm } from './landingFilm.js'
import { oval, paintCover, paintRelay, paintRestSeat, paintTowerRail, shore } from './shoreScenery.js'
// Domain
import { actorScale, aimAngle, beltCamera, chestHeight, coverHeight, feetY, floorY, guardHeadHeight, viewports, worldAim } from './beltCamera.js'
import { stepMotion } from './fighterPose.js'
import { gunAim } from './mission.js'
// Consts
import { fieldArt } from './art.js'
import { AIM_RANGE, COVERS, DECK_HEIGHT, FIGHTERS, GRAB_DURATION, GUARD_FALL_LIFETIME, RELAY, SEATED_DROP, SHORE_POST, WATCHTOWERS, WEAPONS, clamp, ladderFoot, landingClock } from './island.js'

function figure(c, cam, p, rig, cover, time, mine, images, obscured, dialogue) {
  const x = p.x - cam.left, y = feetY(cam, p), size = actorScale(p.y)
  const hero = FIGHTERS[p.fighter], jump = p.jump ? Math.sin(p.jump.progress * Math.PI) : 0
  oval(c, x + 3, y + 1, (18 - jump * 3) * size, 4 * size, '#343c3659')
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  if (hero && !obscured) {
    c.lineWidth = mine ? 1.9 : 1.2
    c.strokeStyle = hero.color
    c.beginPath()
    c.ellipse(0, 0, 20, 4.7, 0, .2, Math.PI * 1.92)
    c.stroke()
    if (p.shield > 0) {
      c.strokeStyle = '#b8f1e4'
      c.fillStyle = '#ceeec71c'
      c.beginPath()
      c.ellipse(0, -39, 30, 46, 0, 0, Math.PI * 2)
      c.fill()
      c.stroke()
    }
  }
  c.save()
  c.translate(0, -jump * 23)
  drawSoldier(c, p.fighter || 'guard', p, rig, time, images.fighterTurns)
  c.restore()
  if (dialogue) {
    const top = p.idle === 'seated' ? -92 : -107
    c.font = '12px Segoe UI,sans-serif'
    c.textAlign = 'center'
    const w = c.measureText(dialogue).width + 16
    c.fillStyle = '#28312be8'
    c.beginPath()
    c.roundRect(-w / 2, top - 4, w, 20, 6)
    c.fill()
    polygon(c,'#28312be8',[-3,top+15,4,top+15,0,top+20])
    c.fillStyle = '#fcf2d5'
    c.fillText(dialogue,0,top+10)
  }
  if (hero && !obscured && !p.grab) {
    const high = p.hp <= 0 ? -30 : p.prone ? -32 : -92 - jump * 22 + cover * 13
    if (mine && p.hp > 0) polygon(c, hero.color, [-4, high - 3, 4, high - 3, 0, high + 2])
    else {
      const label = p.hp > 0 ? hero.name : '✚ ' + Math.floor(p.revive * 50) + '%'
      c.font = 'bold 10px Segoe UI,sans-serif'
      c.textAlign = 'center'
      c.lineWidth = 3
      c.strokeStyle = '#263a33'
      c.strokeText(label, 0, high)
      c.fillStyle = hero.color
      c.fillText(label, 0, high)
    }
  } else if (!hero && !p.heldBy && (p.charge || p.stun || p.hp < p.maxHp)) {
    c.fillStyle = '#3f443b'
    c.fillRect(-12, -92, 24, 3)
    c.fillStyle = p.stun ? '#caa4de' : p.charge ? '#f0ba79' : '#d99b72'
    c.fillRect(-12, -92, 24 * (p.charge ? 1 - p.charge / .54 : p.hp / p.maxHp), 3)
  }
  c.restore()
}

function fallenGuard(c, cam, event, time, atlas, reduced) {
  const age = Math.max(0, time - event.at), size = actorScale(event.y)
  const grabbed = !event.fall || event.fall === 'grab'
  const guard = { angle: event.angle, hp: 1, index: event.index, idle: event.idle, heldProgress: grabbed ? 1 : event.heldProgress }
  const rig = guardFallRig(guard, event.fall, reduced && time >= event.at ? GUARD_FALL_LIFETIME : age, event.at)
  const crown = rig.body(0, rig.pose.waist + rig.pose.lean, rig.pose.hip + rig.pose.chest + rig.pose.head)
  const dx = crown.x, dy = crown.depth * .38
  c.save()
  c.globalAlpha *= clamp((GUARD_FALL_LIFETIME - age) / .48, 0, 1)
  c.translate(event.x - cam.left, feetY(cam, event))
  c.scale(size, size)
  c.fillStyle = '#343c3659'
  c.beginPath()
  c.ellipse(dx/2 + 3, dy/2 + 1, Math.max(18, Math.hypot(dx, dy)*.55), 4.5, Math.atan2(dy, dx), 0, 2*Math.PI)
  c.fill()
  drawSoldier(c, 'guard', guard, rig, event.at, atlas)
  c.restore()
}

function contactY(cam, point, low) {
  const box = COVERS[point.coverIndex], size = actorScale(point.y)
  const height = (point.head ? guardHeadHeight : low ? 13 : chestHeight) - (point.seated ? SEATED_DROP : 0)
  const y = feetY(cam, point) - height * size
  return box ? Math.max(y, floorY(cam, point.y) - coverHeight(box) + 3 * size) : y
}

function contactDepth(point) {
  const box = COVERS[point.coverIndex]
  return box ? box.y + box.h : point.target?.y ?? point.y
}

function laserSight(c, cam, p, muzzle, hit) {
  if (Math.max(p.x, hit.x) < cam.left - 48 || Math.min(p.x, hit.x) > cam.left + cam.width + 48) return
  if (p.prone && COVERS.some(box => obscures(cam, box, p))) return
  const size = actorScale(p.y), x = hit.x - cam.left, y = contactY(cam, hit, p.prone && !hit.target)
  const dx = Math.cos(p.angle), dy = Math.sin(p.angle)
  const range = (hit.x - p.x) * dx + (hit.y - p.y) * dy
  if (range > (muzzle.x * dx + muzzle.depth * dy) * size) {
    c.beginPath()
    c.moveTo(p.x - cam.left + muzzle.x * size, feetY(cam, p) + muzzle.y * size)
    c.lineTo(x, y)
    c.strokeStyle = '#ff344d99'
    c.lineWidth = 1.2
    c.stroke()
  }
  const dot = actorScale(hit.y)
  oval(c, x, y, 3.2 * dot, 3.2 * dot, '#ef193e60')
  oval(c, x, y, 1.6 * dot, 1.6 * dot, '#ff5364')
}

function impact(c, cam, e, time) {
  const age = time - e.at
  const shot = Number.isFinite(e.fromX)
  const special = ['skill', 'stun', 'pulse'].includes(e.kind)
  const duration = special ? .52 : .23
  if (age < 0 || age >= duration || (!special && !shot && e.kind !== 'break')) return
  const x = e.x - cam.left, y = special ? feetY(cam, e) : contactY(cam, e, e.low && e.kind !== 'hit')
  c.save()
  c.globalAlpha = 1 - age / duration
  if (special) {
    const pulse = e.kind === 'pulse', radius = pulse ? WEAPONS.pulse.radius : 63
    c.strokeStyle = pulse ? '#97fff0' : e.kind === 'skill' ? '#d8ffa9' : '#cab0ec'
    c.lineWidth = pulse ? 3.4 : 2
    c.beginPath(); c.ellipse(x,y,6+age*radius*2.35,3+age*radius*.78,0,0,Math.PI*2); c.stroke()
  } else {
    c.strokeStyle = e.kind === 'sand' ? '#ffe4ac' : '#ffebae'; c.lineWidth = 2
    for (let i=0;i<6;i++) {
      const a=i*2.4+e.id,d=age*(e.kind === 'break' ? 68 : 38)
      c.beginPath(); c.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d)
      c.lineTo(x+Math.cos(a)*(d+4),y+Math.sin(a)*(d+4)); c.stroke()
    }
  }
  c.restore()
}

function projectile(c, cam, pulse, t) {
  const x = pulse.fromX + (pulse.x - pulse.fromX) * t - cam.left
  const depth = pulse.fromY + (pulse.y - pulse.fromY) * t, base = floorY(cam, depth), scale = actorScale(depth)
  const y = base - ((1 - t)*(43 + (pulse.fromLift || 0)*DECK_HEIGHT) + Math.sin(t*Math.PI)*42)*scale
  oval(c,x,base,5*scale,2*scale,'#2c3c4166')
  c.save(); c.translate(x,y); c.rotate(t*7)
  c.fillStyle='#243a3b'; c.fillRect(-4,-5,8,10)
  c.fillStyle='#acf5de'; c.fillRect(-4,-2,8,3); c.restore()
}

function obscures(cam, box, p) {
  if (box.kind === 'wire' || box.kind === 'hedgehog') return false
  if (p.y > box.y + box.h || p.x < box.x || p.x > box.x + box.w) return false
  const height = box.kind === 'tower' || box.kind === 'mast' ? 33 * actorScale(box.y+box.h) : coverHeight(box)
  return feetY(cam,p) >= floorY(cam,box.y)-height + (p.prone ? 22 : 61)*actorScale(p.y)
}

export default class IslandView {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })
    this.images = {}
    for (const [name, url] of Object.entries(fieldArt)) {
      const image = new Image()
      image.src = url
      this.images[name] = image
    }
    this.cameras = []
    this.motion = new Map()
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  worldPoint(screenX, screenY, seat = 0, lift = 0) {
    const cam = this.cameras[seat]
    if (!cam) return null
    const bounds = this.canvas.getBoundingClientRect(), x = screenX - bounds.left, y = screenY - bounds.top
    const r = cam.rect
    if (x < r.x || y < r.y || x >= r.x + r.w || y >= r.y + r.h) return null
    const wx = cam.left + (x - r.x) / cam.scale, py = (y - r.y) / cam.scale
    return this.pickGuard(cam, wx, py) || worldAim(cam, x, y, lift)
  }

  // Hit-test the painted silhouettes in front-to-back order, using viewport-local units.
  pickGuard(cam, wx, py) {
    for (let i = this.depths.length - 1; i >= 0; i--) {
      const { prop, actor, rig } = this.depths[i]
      if (prop && prop.kind !== 'wire' && wx >= prop.x && wx <= prop.x + prop.w && py >= floorY(cam, prop.y) - coverHeight(prop) && py <= floorY(cam, prop.y + prop.h)) break
      if (!actor || actor.fighter) continue
      const size = actorScale(actor.y)
      const x = (wx - actor.x) / size, y = (py - feetY(cam, actor)) / size
      if (Math.hypot((x - rig.head.x)/9, (y - rig.head.y)/10) <= 1) return { x: actor.x, y: actor.y, headTarget: actor.id }
      if (Math.abs(x) <= 16 && y <= 0 && y >= rig.head.y - 10) return { x: actor.x, y: actor.y }
    }
    return null
  }

  stickAim(dx, dy, seat, player) {
    const cam = this.cameras[seat]
    if (!cam) return { angle: Math.atan2(dy, dx) }
    const angle = aimAngle(cam, dx, dy, player.lift)
    if (!WEAPONS[player.weapon]?.capacity) return { angle }
    const length = Math.hypot(dx, dy), ux = dx / length, uy = dy / length
    const startY = feetY(cam, player) - (player.prone ? 13 : chestHeight) * actorScale(player.y)
    let nearest = Infinity, picked = null
    for (const { actor, rig } of this.depths) {
      if (!actor || actor.fighter || Math.hypot(actor.x - player.x, actor.y - player.y) > AIM_RANGE) continue
      const size = actorScale(actor.y)
      const x = actor.x + rig.head.x * size, y = feetY(cam, actor) + rig.head.y * size
      if (x < cam.left || x > cam.left + cam.width || y < 0 || y > cam.height) continue
      const along = (x - player.x) * ux + (y - startY) * uy
      const across = (x - player.x) * uy - (y - startY) * ux
      if (along <= 0 || along >= nearest || Math.abs(across) > 10 * size) continue
      const hit = this.pickGuard(cam, player.x + along * ux, startY + along * uy)
      if (hit?.headTarget !== actor.id) continue
      nearest = along
      picked = { angle: Math.atan2(actor.y - player.y, actor.x - player.x), headTarget: actor.id }
    }
    return picked || { angle }
  }

  draw(state, ids, dt) {
    const { canvas, ctx: c } = this, width = canvas.clientWidth, height = canvas.clientHeight
    if (!width || !height) return
    const ratio = Math.min(devicePixelRatio || 1, 2)
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    if (state.phase === 'landing') {
      landingFilm(c, this.images, state.players, landingClock(state), width, height, this.reduced, state.briefing)
      return
    }
    for (const p of state.players) {
      this.motion.set(p.id, stepMotion(this.motion.get(p.id), p, dt))
    }
    const actors = [...state.players, ...state.enemies].map(p => {
      if (p.heldBy) {
        const grab = state.players.find(f => f.id === p.heldBy)?.grab
        if (grab) return { ...p, heldProgress: 1 - grab.left / GRAB_DURATION }
      }
      if (p.grab) {
        const other = state.enemies.find(e => e.id === p.grab.target)
        if (other) {
          const t = Math.min(1, (GRAB_DURATION - p.grab.left) / .16)
          return { ...p, x: p.x + (other.x - Math.cos(p.angle)*13 - p.x)*t,
            y: p.y + (other.y - Math.sin(p.angle)*13 + 1 - p.y)*t }
        }
      }
      return p
    })
    const time = this.reduced ? 0 : state.time
    const figures = actors.map(actor => {
      const motion = this.motion.get(actor.id), cover = motion?.cover || 0
      return { depth: actor.y, actor, cover, rig: soldierRig(actor, motion?.gait || 0, cover, time, motion?.travel) }
    })
    const depths = [
      ...COVERS.map(prop => ({ depth: prop.y + prop.h, prop })),
      ...WATCHTOWERS.map(rail => ({ depth: ladderFoot(rail).y + .5, rail })),
      { depth: SHORE_POST[0].y - .1, seat: true },
      ...figures,
      ...state.events.map(event => ({ depth: contactDepth(event) + .1, event })),
      ...(state.pulses || []).map(pulse => {
        const t = clamp((state.time-pulse.at)/WEAPONS.pulse.duration,0,1)
        return { depth: pulse.fromY + (pulse.y-pulse.fromY)*t, pulse, t }
      })
    ]
    for (const { actor, rig } of figures) {
      if (!actor.fighter || !WEAPONS[actor.weapon]?.capacity || actor.hp <= 0 || actor.reloadTime || actor.jump || actor.grab || actor.climbing) continue
      const hit = gunAim(actor, state.enemies)
      depths.push({ depth: contactDepth(hit) + .05, sight: { actor, muzzle: rig.muzzle, hit } })
    }
    depths.sort((a, b) => a.depth - b.depth)
    this.depths = depths
    const conversation = state.enemies.filter(e => e.idle && !e.stun).length === 2
    const beat = (state.time - state.startedAt) % 12
    const panels = viewports(ids.length, width, height)
    this.cameras = ids.map((id, i) => beltCamera(panels[i], state.players.find(p => p.id === id)?.x ?? 0))
    this.cameras.forEach((cam, i) => {
      const r = cam.rect
      c.save()
      c.translate(r.x, r.y)
      c.beginPath()
      c.rect(0, 0, r.w, r.h)
      c.clip()
      c.scale(cam.scale, cam.scale)
      shore(c, cam, this.images, this.reduced ? 0 : state.time)
      if (RELAY.x+RELAY.radius >= cam.left && RELAY.x-RELAY.radius <= cam.left+cam.width) paintRelay(c,cam,state)
      for (const row of depths) {
        if (row.rail) { paintTowerRail(c, cam, row.rail); continue }
        if (row.seat) { paintRestSeat(c, cam, this.images); continue }
        if (row.sight) {
          const { actor, muzzle, hit } = row.sight
          laserSight(c, cam, actor, muzzle, hit)
          continue
        }
        if (row.event) {
          const e = row.event
          if (e.kind === 'down') fallenGuard(c, cam, e, state.time, this.images.fighterTurns, this.reduced)
          else impact(c, cam, e, state.time)
          continue
        }
        if (row.pulse) { projectile(c, cam, row.pulse, row.t); continue }
        const obj = row.prop || row.actor
        if (obj.x + (obj.w || 0) < cam.left - 95 || obj.x > cam.left + cam.width + 95) continue
        if (row.prop) paintCover(c, cam, obj, this.images, state.phase === 'won')
        else {
          const hidden = COVERS.some(box => obscures(cam, box, obj))
          if (hidden && obj.prone) continue
          let dialogue = ''
          if (conversation && obj.idle === 'seated' && beat < 2.8) dialogue = 'Скоро смена?'
          if (conversation && obj.idle === 'smoking' && beat > 3.2 && beat < 6.2) dialogue = 'Как стемнеет.'
          figure(c, cam, obj, row.rig, row.cover, time, obj.id === ids[i], this.images, hidden, dialogue)
        }
      }
      nearBranches(c, cam, this.images.jungle, time, this.reduced)
      c.restore()
      if (ids.length > 1) {
        c.fillStyle = '#15211e'
        if (r.x > 0) c.fillRect(r.x - 1, r.y, 3, r.h)
        if (r.y > 0) c.fillRect(r.x, r.y - 1, r.w, 3)
      }
    })
  }
}
