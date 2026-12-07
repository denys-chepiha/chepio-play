// Components
import { drawSoldier, polygon } from './fighterAnimation.js'
import { landingFilm } from './landingFilm.js'
import { oval, paintCover, paintRelay, shore } from './shoreScenery.js'
// Domain
import { actorScale, aimAngle, beltCamera, chestHeight, coverHeight, floorY, viewports, worldAim } from './beltCamera.js'
import { stepMotion } from './fighterPose.js'
// Consts
import { fieldArt } from './art.js'
import { COVERS, FIGHTERS, GRAB_DURATION, RELAY, WEAPONS, clamp, landingClock } from './island.js'

function figure(c, cam, p, motion, time, mine, images, reduced, obscured) {
  const x = p.x - cam.left, y = floorY(cam, p.y), size = actorScale(p.y)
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
  drawSoldier(c, p.fighter || 'guard', p, motion?.gait || 0, motion?.cover || 0, reduced ? 0 : time, images.fighterTurns, motion?.heading)
  c.restore()
  if (hero && !obscured && !p.grab) {
    const high = p.hp <= 0 ? -30 : p.prone ? -32 : -92 - jump * 22 + (motion?.cover || 0) * 13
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

function impact(c, cam, e, time) {
  let age = time - e.at
  if (age < 0 || age > .55) return
  const shot = Number.isFinite(e.fromX)
  const special = ['skill', 'stun', 'pulse'].includes(e.kind)
  if (!special && !shot && e.kind !== 'break') return
  const x = e.x - cam.left, y = floorY(cam, e.y) - (special ? 0 : (e.kind === 'sand' ? 4 : chestHeight) * actorScale(e.y))
  c.save()
  if (shot) {
    const sourceX = e.fromX - cam.left, sourceY = floorY(cam, e.fromY) - (e.low ? 13 : chestHeight) * actorScale(e.fromY)
    const length = Math.hypot(x - sourceX, y - sourceY)
    const enemy = e.owner.startsWith('guard')
    const ink = e.quiet ? '#a9eff6' : enemy ? '#ff9258' : '#ffe07d', core = '#ffffe4'
    const muzzle = Math.min(length * .45, (e.quiet ? 27 : 36) * actorScale(e.fromY) * Math.abs(Math.cos(e.facing || 0)))
    const sx = sourceX + (x-sourceX) * muzzle / Math.max(1,length), sy = sourceY + (y-sourceY) * muzzle / Math.max(1,length)
    const flight = clamp(length / 1250, .115, .31)
    if (age < flight) {
      const t = age / flight, tail = Math.max(0, t - (e.quiet ? .165 : .215))
      const hx = sx + (x-sx)*t, hy = sy + (y-sy)*t, tx = sx+(x-sx)*tail, ty = sy+(y-sy)*tail
      c.lineCap = 'round'
      c.beginPath(); c.moveTo(tx,ty); c.lineTo(hx,hy)
      c.strokeStyle = '#283938e8'; c.lineWidth = e.quiet ? 4 : 5.2; c.stroke()
      c.strokeStyle = ink; c.lineWidth = e.quiet ? 2 : 3.2; c.stroke()
      oval(c,hx,hy,e.quiet ? 2.8 : 3.6,e.quiet ? 2.1 : 2.5,core)
      c.restore(); return
    }
    age -= flight
  }
  c.globalAlpha = Math.max(0,1-age/(special ? .52 : .23))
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
  const y = base - ((1 - t)*43 + Math.sin(t*Math.PI)*42)*scale
  oval(c,x,base,5*scale,2*scale,'#2c3c4166')
  c.save(); c.translate(x,y); c.rotate(t*7)
  c.fillStyle='#243a3b'; c.fillRect(-4,-5,8,10)
  c.fillStyle='#acf5de'; c.fillRect(-4,-2,8,3); c.restore()
}

function obscures(cam, box, p) {
  if (p.y > box.y + box.h || p.x < box.x || p.x > box.x + box.w) return false
  const height = box.kind === 'tower' || box.kind === 'mast' ? 33 * actorScale(box.y+box.h) : coverHeight(box)
  return floorY(cam,p.y) >= floorY(cam,box.y)-height + (p.prone ? 22 : 61)*actorScale(p.y)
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

  worldPoint(screenX, screenY, seat = 0) {
    const cam = this.cameras[seat]
    if (!cam) return null
    const bounds = this.canvas.getBoundingClientRect(), x = screenX - bounds.left, y = screenY - bounds.top
    const r = cam.rect
    if (x < r.x || y < r.y || x >= r.x + r.w || y >= r.y + r.h) return null
    const wx = cam.left + (x - r.x) / cam.scale, py = (y - r.y) / cam.scale
    // Pick the visible silhouette, respecting foreground cover. Rays still resolve in the mission.
    for (let i = this.depths.length - 1; i >= 0; i--) {
      const { prop, actor } = this.depths[i]
      if (prop && wx >= prop.x && wx <= prop.x + prop.w && py >= floorY(cam, prop.y) - coverHeight(prop) && py <= floorY(cam, prop.y + prop.h)) break
      if (!actor || actor.fighter) continue
      const size = actorScale(actor.y), feet = floorY(cam, actor.y)
      if (Math.abs(wx - actor.x) <= 16 * size && py >= feet - 84 * size && py <= feet) return { x: actor.x, y: actor.y }
    }
    return worldAim(cam, x, y)
  }

  stickAngle(dx, dy, seat) {
    const cam = this.cameras[seat]
    return cam ? aimAngle(cam, dx, dy) : Math.atan2(dy, dx)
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
      this.motion.set(p.id, stepMotion(this.motion.get(p.id), p, dt, this.reduced))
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
    const depths = [
      ...COVERS.map(prop => ({ depth: prop.y + prop.h, prop })),
      ...actors.map(actor => ({ depth: actor.y, actor })),
      ...state.events.map(event => ({ depth: Math.max(event.y, event.fromY ?? event.y) + .1, event })),
      ...(state.pulses || []).map(pulse => {
        const t = clamp((state.time-pulse.at)/WEAPONS.pulse.duration,0,1)
        return { depth: pulse.fromY + (pulse.y-pulse.fromY)*t, pulse, t }
      })
    ].sort((a, b) => a.depth - b.depth)
    this.depths = depths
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
        if (row.event) {
          const e = row.event, age = state.time - e.at
          if (e.kind === 'down' && age >= 0) {
            c.save()
            c.globalAlpha = clamp((.55 - age) / .25, 0, 1)
            c.translate(e.x - cam.left, floorY(cam,e.y))
            const scale = actorScale(e.y)
            c.scale(scale, scale)
            drawSoldier(c,'guard',{hp:1,angle:e.angle,heldBy:e.owner,heldProgress:1},0,0,0,this.images.fighterTurns)
            c.restore()
          } else impact(c, cam, e, state.time)
          continue
        }
        if (row.pulse) { projectile(c, cam, row.pulse, row.t); continue }
        const obj = row.prop || row.actor
        if (obj.x + (obj.w || 0) < cam.left - 95 || obj.x > cam.left + cam.width + 95) continue
        if (row.prop) paintCover(c, cam, obj, this.images, state.phase === 'won')
        else {
          const hidden = COVERS.some(box => obscures(cam, box, obj))
          if (hidden && obj.prone) continue
          figure(c, cam, obj, this.motion.get(obj.id), state.time, obj.id === ids[i], this.images, this.reduced, hidden)
        }
      }
      c.restore()
      if (ids.length > 1) {
        c.fillStyle = '#15211e'
        if (r.x > 0) c.fillRect(r.x - 1, r.y, 3, r.h)
        if (r.y > 0) c.fillRect(r.x, r.y - 1, r.w, 3)
      }
    })
  }
}
