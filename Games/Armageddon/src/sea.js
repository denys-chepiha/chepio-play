const TAU = Math.PI * 2
export const SURFACE_FADE = .14
const surfaceTextures = new WeakMap()

// Feather the painted layers once so the moving water shows through their overlapping edges.
export function featheredSurface(image) {
  if (surfaceTextures.has(image)) return surfaceTextures.get(image)
  const texture = document.createElement('canvas')
  texture.width = image.naturalWidth || image.width
  texture.height = image.naturalHeight || image.height
  const ctx = texture.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const mask = ctx.createLinearGradient(0, 0, 0, texture.height * SURFACE_FADE)
  mask.addColorStop(.15, 'transparent')
  mask.addColorStop(1, '#000')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = mask
  ctx.fillRect(0, 0, texture.width, texture.height)
  surfaceTextures.set(image, texture)
  return texture
}

const rollingTextures = new WeakMap()

function crossSwell(u, time) {
  const swell = u * TAU * 1.45 - time * 1.65
  const chop = u * TAU * 3.2 + time * 1.21 + .45 * Math.sin(swell)
  return .032 * Math.sin(swell) + .013 * Math.sin(chop) + .004 * Math.sin(u * TAU * 6.3 - time * 2.5)
}

function swellPhase(depth, time) {
  return 11 * Math.log1p(4.5 * depth) - time * 1.85
}

function depthSwell(depth, phase) {
  return depth * (.031 * Math.sin(phase) + .012 * Math.sin(phase * 1.63 + .8))
}

// Height relative to the water band. Swimmers and the painted crests ride the same swell.
export function waterLift(x, depth, time, pan) {
  return depth * crossSwell(.06 + pan * .05 + x * .84, time) + depthSwell(depth, swellPhase(depth, time))
}

// Lift the painted crests across the wind, then refract them along the swell in waterSurface.
// All split-screen cameras share this first pass for a given frame.
function rollingTexture(image, time) {
  let roll = rollingTextures.get(image)
  if (!roll) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.min(896, image.naturalWidth)
    canvas.height = Math.round(canvas.width * image.naturalHeight / image.naturalWidth)
    roll = { canvas, ctx: canvas.getContext('2d'), time: null }
    rollingTextures.set(image, roll)
  }
  if (roll.time === time) return roll.canvas
  const { ctx, canvas } = roll, w = canvas.width, h = canvas.height
  const source = featheredSurface(image)
  ctx.clearRect(0, 0, w, h)
  for (let x = 0; x < w; x += 6) {
    const column = Math.min(6, w - x)
    const lift = crossSwell((x + column / 2) / w, time)
    ctx.drawImage(source, x / w * source.width, 0, column / w * source.width, source.height,
      x, 0, column, h * (1.055 + lift))
  }
  roll.time = time
  return canvas
}

let flightTile
function repeatingWater(source, time) {
  const half = Math.floor(source.width * .54)
  if (flightTile?.source !== source) {
    const canvas = document.createElement('canvas')
    canvas.width = half * 2; canvas.height = source.height
    flightTile = { source, canvas, ctx: canvas.getContext('2d'), time: null }
  }
  if (flightTile.time !== time) {
    const { ctx, canvas } = flightTile
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(source, source.width - half, 0, half, source.height, 0, 0, half, source.height)
    ctx.save(); ctx.translate(canvas.width, 0); ctx.scale(-1, 1)
    ctx.drawImage(source, source.width - half, 0, half, source.height, 0, 0, half, source.height)
    ctx.restore()
    flightTile.time = time
  }
  return flightTile.canvas
}

export function waterSurface(c, image, x, y, w, h, time, pan = 0, detailed = false, travel = null) {
  if (h < 1) return
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  if (image?.naturalWidth) {
    const texture = rollingTexture(image, time)
    const tile = travel === null ? null : repeatingWater(texture, time)
    const rows = detailed ? 64 : 18
    const step = 1.06 / rows
    const transform = c.getTransform()
    // Adjacent strips share a device-pixel boundary, including in scaled local views.
    const snap = v => (Math.round(v * transform.d + transform.f) - transform.f) / transform.d
    let top = snap(0)
    for (let i = 0; i < rows; i++) {
      const a = i * step, b = (i + 1) * step
      const phase = swellPhase((a + b) / 2, time)
      const drift = (.005 + a * .016) * (Math.cos(phase) + .4 * Math.cos(phase * 1.63 + .8))
      const bottom = snap(h * (b + depthSwell(b, swellPhase(b, time))))
      const sx = texture.width * (.06 + pan * .05 + drift)
      const sy = texture.height * (.008 + .92 * a)
      const sourceHeight = texture.height * .92 * step
      if (tile) {
        const period = w * (.43 + a * 2.45)
        const center = w * (.5 + drift) - (travel % 1) * period
        let left = center - Math.ceil(center / period) * period
        for (; left < w; left += period) {
          c.drawImage(tile, 0, sy, tile.width, sourceHeight, left, top, period + .5, bottom - top)
        }
      } else {
        c.drawImage(texture, sx, sy, texture.width * .84, sourceHeight, 0, top, w, bottom - top)
      }
      top = bottom
    }
  } else {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#57828400'); g.addColorStop(SURFACE_FADE, '#578284')
    g.addColorStop(.55, '#427676'); g.addColorStop(1, '#28565d')
    c.fillStyle = g; c.fillRect(0, 0, w, h)
  }
  const light = c.createLinearGradient(w * .5, 0, w * .5 + h * .12, h)
  for (let i = 0; i <= 32; i++) {
    const depth = i / 32
    const phase = swellPhase(depth, time)
    const slope = .72 * Math.cos(phase) + .28 * Math.cos(phase * 1.63 + .8)
    const opacity = depth * Math.abs(slope) * .18
    light.addColorStop(depth, slope > 0 ? 'rgba(177,211,198,' + opacity + ')' : 'rgba(14,58,66,' + opacity + ')')
  }
  c.fillStyle = light
  c.fillRect(0, 0, w, h)
  c.restore()
}

export function ripple(c, x, y, rx, ry, color, width, start = 0, end = TAU) {
  c.beginPath()
  c.ellipse(x, y, Math.max(.2, rx), Math.max(.2, ry), 0, start, end)
  c.strokeStyle = color; c.lineWidth = width; c.stroke()
}

let washPatch
function pushWater(c, time, power) {
  const width = 320, height = 56, rx = width / 2, ry = height / 2
  const { a, d, e, f } = c.getTransform()
  if (e + rx * a < 0 || e - rx * a > c.canvas.width) return
  if (!washPatch) {
    const patch = document.createElement('canvas'), mask = document.createElement('canvas')
    patch.width = mask.width = width; patch.height = mask.height = height
    const m = mask.getContext('2d')
    m.translate(rx, ry); m.scale(rx, ry)
    const edge = m.createRadialGradient(0, 0, 0, 0, 0, 1)
    edge.addColorStop(0, '#000'); edge.addColorStop(.35, '#000e'); edge.addColorStop(1, 'transparent')
    m.fillStyle = edge; m.fillRect(-1, -1, 2, 2)
    washPatch = { patch, mask, ctx: patch.getContext('2d') }
  }
  const { patch, mask, ctx } = washPatch
  ctx.clearRect(0, 0, width, height)
  ctx.drawImage(c.canvas, e - rx * a, f - ry * d, width * a, height * d, 0, 0, width, height)
  ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0)
  ctx.globalCompositeOperation = 'source-over'
  // Displace the waves already visible at the rotor footprint, with pressure fronts travelling outwards.
  let left = -rx
  for (let x = 0; x < width; x += 8) {
    const u = (x + 8 - rx) / rx, envelope = (1 - u * u) * power
    const front = Math.abs(u) * 13 - time * 5.6
    const right = x + 8 - rx + u * envelope * (22 + 7 * Math.cos(front))
    const dip = envelope * (2.5 + 3.2 * Math.sin(front))
    c.drawImage(patch, x, 0, 8, height, left, dip - ry, right - left, height)
    left = right
  }
}

export function rotorWash(c, x, water, unit, time, power, speed) {
  c.save()
  c.translate(x, water); c.scale(unit, unit * .85)
  pushWater(c, time, power)
  c.globalAlpha = power
  const spread = 112 + power * 33
  const shadow = c.createRadialGradient(0, 0, 2, 0, 0, spread)
  shadow.addColorStop(0, '#0f394caa'); shadow.addColorStop(.48, '#9cc7bc77'); shadow.addColorStop(1, '#d4e4cc00')
  c.save(); c.scale(1, .14); c.fillStyle = shadow; c.fillRect(-spread, -spread, spread * 2, spread * 2); c.restore()
  // Air pushes a trough and a raised lip out to both sides. Older fronts trail the moving source.
  for (let i = 0; i < 4; i++) {
    const age = (time * .94 + i / 4) % 1, radius = 16 + age * spread
    const center = -age * speed * .58
    c.globalAlpha = power * Math.sin(Math.PI * age) * (1 - age)
    for (const side of [-1, 1]) {
      const tip = center + side * radius, end = tip - side * radius * .48
      c.fillStyle = '#224e579e'
      c.beginPath(); c.moveTo(end, -radius * .13)
      c.bezierCurveTo(tip, -radius * .10, tip + side * 4, radius * .06, end, radius * .16)
      c.quadraticCurveTo(tip + side * 18, radius * .02, end, -radius * .13); c.fill()
      c.fillStyle = '#c4e0d09c'
      c.beginPath(); c.moveTo(tip - side * 6, -radius * .07)
      c.quadraticCurveTo(tip + side * 14, radius * .03, end, radius * .17)
      c.quadraticCurveTo(tip + side * 8, radius * .03, tip - side * 6, -radius * .07); c.fill()
    }
  }
  for (let i = 0; i < 24; i++) {
    const age = (time * .92 + i * .618) % 1, angle = i * 2.4
    const radius = 18 + age * spread
    const px = Math.cos(angle) * radius - age * speed * .72, py = Math.sin(angle) * radius * .14
    const length = (8 + age * 18) * Math.cos(angle), curl = Math.sin(angle) * 2.8
    c.globalAlpha = power * Math.sin(Math.PI * age) * (1 - age * .6)
    c.fillStyle = i % 3 ? '#cce0d4b8' : '#e1ecdc'
    c.beginPath(); c.moveTo(px - length, py - curl)
    c.quadraticCurveTo(px, py + curl, px + length, py)
    c.quadraticCurveTo(px, py + curl + 1.7, px - length, py - curl); c.fill()
  }
  for (let i=0;i<16;i++) {
    const age=(time*.91+i*.618)%1, side=i%2 ? 1 : -1
    const px=side*(20+age*102)-age*speed*.46, py=-Math.sin(age*Math.PI)*(5+i%4*3)
    const radius=7+age*13, mist=c.createRadialGradient(px,py,0,px,py,radius)
    mist.addColorStop(0,'#e3f0e2bd'); mist.addColorStop(1,'#e3f0e200')
    c.globalAlpha=power*.36*Math.sin(age*Math.PI); c.fillStyle=mist
    c.fillRect(px-radius,py-radius,radius*2,radius*2)
  }
  c.fillStyle = '#e6f4e3'
  for (let i = 0; i < 66; i++) {
    const a = (time * 1.6 + i * .618) % 1, side = i % 2 ? 1 : -1
    const distance = 17 + (i % 9) * 4 + a * (62 + i % 27)
    const lift = Math.sin(a * Math.PI) * (5 + i % 17)
    c.globalAlpha = power * (1 - a) * .8
    c.fillRect(side * distance - a * speed * .36, Math.sin(i * 5.3) * 6 - lift, 1 + a * 3, 1.2)
  }
  c.restore()
}
