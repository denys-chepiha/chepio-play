// Components
import { drawFlightFighter, polygon } from './fighterAnimation.js'
import { ripple, rotorWash, SURFACE_FADE, waterLift, waterSurface } from './sea.js'
import { oval, paintBay, paintSand } from './shoreScenery.js'
// Consts
import { BRIEFING_DURATION, DROP_DURATION, FIGHTER_IDS, FLYBY_SPEED, LANDING_DURATION, clamp, dropTime, dropX, flightX } from './island.js'

function rotor(c, x, y, radius, depth, time, tail = false) {
  c.save(); c.translate(x, y)
  if (tail) c.rotate(-.30)
  c.globalAlpha = .12
  oval(c, 0, 0, radius, radius * depth, '#9ca89c')
  const angle = time * (tail ? 24 : 14)
  for (let trail = 2; trail >= 0; trail--) {
    c.globalAlpha = [1, .28, .12][trail]
    for (let i = 0; i < 4; i++) {
      const a = angle + i * Math.PI / 2 - trail * .22
      const dx = Math.cos(a) * radius, dy = Math.sin(a) * radius * depth
      const thick = tail ? 3 : 2.8 + (1 + Math.sin(a)) * 1.2
      polygon(c, i % 2 ? '#263c40' : '#435553', [0,-thick,dx*.83,dy-thick,dx,dy,dx*.83,dy+thick*.6,0,thick])
      polygon(c, '#bdab83', [dx*.83,dy-thick*.75,dx,dy,dx*.86,dy+thick*.3])
    }
  }
  c.globalAlpha = 1; oval(c, 0, 0, tail ? 5 : 10, tail ? 4 : 3.8, '#323c36')
  c.restore()
}

const fuselageScale = .65, passengerScale = .86
const sillY = 150
const aircraftRoll = t => .065 + Math.sin(t * 5.2) * .008
const seatX = (seat, count) => 350 + (seat - (count - 1)/2) * 31

// Use the same rolling airframe and sill anchor for the last seated and first free frame.
function seatOffset(seat, count, size, time) {
  const roll = aircraftRoll(time), dx = seatX(seat,count)-377, dy = sillY-153
  return { x: (dx*Math.cos(roll) - dy*Math.sin(roll))*size*fuselageScale,
    y: (dx*Math.sin(roll) + dy*Math.cos(roll))*size*fuselageScale }
}

function helicopter(c, image, x, y, size, t, passengers, atlas, dropClock = -1) {
  if (!image?.naturalWidth) return
  c.save()
  // The cutout supplies the fuselage. Only the two animated rotors occupy their sweep areas.
  c.translate(x, y)
  c.scale(size * fuselageScale, size * fuselageScale)
  c.rotate(aircraftRoll(t))
  c.translate(-377, -153)
  c.save()
  c.beginPath()
  c.moveTo(0, 99); c.lineTo(26, 55); c.lineTo(32, 41); c.lineTo(58, 45); c.lineTo(90, 83)
  c.lineTo(230, 53); c.lineTo(337, 40); c.lineTo(340, 23); c.lineTo(359, 21); c.lineTo(360, 12)
  c.lineTo(392, 12); c.lineTo(395, 22); c.lineTo(411, 24); c.lineTo(411, 40); c.lineTo(600, 41)
  c.lineTo(600, 195); c.lineTo(0, 195); c.closePath(); c.clip()
  c.drawImage(image, 0, 0, 600, 195)
  c.restore()
  // Open the sliding panel all the way. The painted inner wall and metal lip frame the bench.
  const sx = image.naturalWidth/600, sy = image.naturalHeight/195
  c.drawImage(image, 348*sx, 85*sy, 72*sx, 74*sy, 278, 85, 142, 74)
  c.fillStyle = '#4c4a3c'; c.fillRect(285,147,127,3)
  for (const [i, p] of passengers.entries()) {
    const seat = seatX(i,passengers.length)
    c.fillStyle = '#363c37'; c.fillRect(seat-12,126,24,21)
    c.fillStyle = '#736b52'; c.fillRect(seat-13,146,26,3)
    if (dropClock >= dropTime(i)) continue
    c.save(); c.translate(seat,sillY); c.scale(passengerScale,passengerScale)
    drawFlightFighter(c,p.fighter,atlas,i,t,0,true)
    c.restore()
  }
  rotor(c, 377, 29, 215, .105, t)
  rotor(c, 38, 42, 41, .83, t, true)
  c.restore()
}

function jumper(c, fighter, x, hipY, unit, seat, time, progress, atlas) {
  const size = unit*fuselageScale*passengerScale
  c.save()
  c.translate(x, hipY)
  c.rotate(aircraftRoll(dropTime(seat)) * (1-progress))
  c.scale(size, size)
  drawFlightFighter(c,fighter,atlas,seat,time,progress,false)
  c.restore()
}

function splash(c, x, y, size, age) {
  if (age < 0 || age > .8) return
  c.save(); c.translate(x, y); c.scale(size, size)
  c.globalAlpha = Math.max(0, 1 - age / .8)
  ripple(c, 0, 0, 5 + age * 48, 1 + age * 8, '#d2e4d3a8', 1.4, .18, 2.8)
  for (let i = 0; i < 18; i++) {
    const d = ((i * .618 % 1) * 108 - 40) * age
    const rise = age * (62 + (i * .414 % 1) * 98) - age * age * 210
    if (rise > 0) oval(c, d, -rise, .8 + age + i % 3 * .15, 1.7 - age, '#e1e9d8')
  }
  c.restore()
}

function swimmer(c, image, fighter, x, y, unit, phase, submerged = 0) {
  c.save(); c.translate(x, y); c.scale(unit, unit)
  const wave = Math.sin(phase * Math.PI * 2), cell = FIGHTER_IDS.indexOf(fighter)
  for (let i = 0; i < 8; i++) {
    const age = (phase * .51 + i / 8) % 1, side = i % 2 ? 1 : -1
    const tail = -15 - age * 57, spread = 1 + age * 7
    const crest = 1 + side * spread + age * Math.sin(phase * 2 + i) * 1.2
    c.globalAlpha = Math.sin(age * Math.PI) * (1 - age) * .75
    c.fillStyle = '#c9dfd4'
    c.beginPath()
    c.moveTo(tail + 8, crest - side)
    c.quadraticCurveTo(tail, crest, tail - 6 - age * 8, crest + side * 1.6)
    c.quadraticCurveTo(tail, crest + side * 1.7, tail + 8, crest - side)
    c.fill()
  }
  c.globalAlpha = 1
  c.save()
  c.beginPath(); c.moveTo(-26, -30); c.lineTo(22, -30); c.lineTo(22, 0)
  c.bezierCurveTo(11, 3 + wave, -11, -1.5 - wave, -26, 1); c.closePath(); c.clip()
  c.translate(0, 1 + wave * .9 + submerged)
  c.rotate(wave * .018)
  if (image?.naturalWidth) {
    const w = image.naturalWidth / 4
    c.drawImage(image, w * cell, 0, w, image.naturalHeight, -25, -18.5, 45, 21)
  } else { oval(c, -10, -3, 13, 6, '#526250'); oval(c, 10, -7, 7, 9, '#344c48') }
  c.restore()
  c.fillStyle = '#c5dcd0a8'
  c.beginPath(); c.moveTo(-9, 1 + wave)
  c.quadraticCurveTo(9, 3.5, 21, -.5 - wave); c.quadraticCurveTo(14, 4.5, -9, 1 + wave); c.fill()
  c.restore()
}

const flightY = (t, height, unit) => height * (.44 - t * .013) + Math.sin(t * 4) * unit * 1.2

function flightLayer(c, atlas, row, x, baseline, width, opacity) {
  if (!atlas?.naturalWidth) return
  const cell = atlas.naturalHeight / 4, height = width * cell / atlas.naturalWidth
  c.save()
  c.globalAlpha = opacity
  c.drawImage(atlas, 0, row * cell, atlas.naturalWidth, cell, x, baseline - height, width, height)
  c.restore()
}

function approachFlight(c, images, squad, time, w, h, unit) {
  const progress = time / BRIEFING_DURATION, horizon = h * .58
  const span = Math.min(w, h * 2.7)
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#527282'); sky.addColorStop(.52, '#d6baa1')
  sky.addColorStop(.58, '#b8c2b9'); sky.addColorStop(.64, '#658d91'); sky.addColorStop(1, '#28565d')
  c.fillStyle = sky; c.fillRect(0, 0, w, h)
  if (images.bay?.naturalWidth) {
    const bay = images.bay, skyHeight = bay.height * .4
    const scale = Math.max(w / (bay.width * .80), horizon / skyHeight)
    const cropW = w / scale, cropH = horizon / scale
    c.save(); c.globalAlpha = .67
    c.drawImage(bay, (bay.width - cropW) * (.08 + progress * .72), (skyHeight - cropH) * .5, cropW, cropH, 0, 0, w, horizon)
    c.restore()
    const haze = c.createLinearGradient(0, horizon * .48, 0, horizon)
    haze.addColorStop(0, '#c6b7a200'); haze.addColorStop(1, '#b8c2b9')
    c.fillStyle = haze; c.fillRect(0, horizon * .48, w, horizon * .52)
  }
  const layers = images.flightLayers
  flightLayer(c, layers, 0, w * (.42 - .012 * time), h * .23, span * .51, .49)
  flightLayer(c, layers, 0, w * (1.29 - .030 * time), h * .32, span * .78, .74)
  const waterHeight = h - horizon
  waterSurface(c, images.water, 0, horizon, w, waterHeight + 1, time, .45, true, time * .48)
  flightLayer(c, layers, 1, w * (1.16 - .023 * time), horizon + h * .006, span * (.33 + progress * .28), .66)
  flightLayer(c, layers, 2, w * (1.57 - .048 * time), horizon + h * .026, span * (.37 + progress * .30), .88)
  flightLayer(c, layers, 3, w * (2.36 - .059 * time), horizon + h * .059, span * (.39 + progress * .38), 1)
  const hx = w * (.49 + .045 * Math.sin(time * .23) + .015 * Math.sin(time * .71))
  const hy = h * (.39 + .022 * Math.sin(time * .40)) + unit * Math.sin(time * 3.2)
  const depth = .57, water = horizon + waterHeight * (depth + waterLift(hx / w, depth, time, .45))
  const seaSpeed = w * .48 * (.43 + depth * 2.45)
  rotorWash(c, hx - unit * 17, water, unit, time, .82, seaSpeed / unit)
  helicopter(c, images.transport, hx, hy, unit * 1.42, time, squad, images.fighterTurns)
}

export function landingFilm(c, images, players, elapsed, width, height, reduced, longFlight = false) {
  const clock = clamp(elapsed, 0, LANDING_DURATION)
  const t = reduced ? (clock < 3.85 ? 1.45 : clock < 7.15 ? 5.7 : 8.7) : clock
  const squad = players.length > 1 ? players : [...players, { fighter: players[0].fighter === 'reef' ? 'amber' : 'reef' }]
  const fh = Math.min(height * .85, Math.max(width / 2.22, height * .53)), top = (height - fh) / 2
  c.fillStyle = '#101b1c'; c.fillRect(0, 0, width, height)
  c.save(); c.translate(0, top)
  c.beginPath(); c.rect(0, 0, width, fh); c.clip()
  const unit = Math.min(width / 810, fh / 315)
  if (elapsed < 0) {
    const flight = BRIEFING_DURATION + elapsed
    approachFlight(c, images, squad, reduced ? Math.floor(flight / 8) * 8 : flight, width, fh, unit)
    c.restore()
    return
  }
  const wide = t < 3.85, close = !wide && t < 7.15, sky = fh * (wide ? .71 : close ? .35 : .47)
  const waterHeight = fh - sky + 2
  const pan = .2 + t * .036
  const surfaceY = (x, y) => y + waterHeight * waterLift(x / width, (y - sky + 1) / waterHeight, t, pan)
  paintBay(c, images.bay, width, sky + waterHeight * (SURFACE_FADE + .04), wide ? .20 + t * .06 : .24 + t * .022, wide ? 1.08 : 1)
  waterSurface(c, images.water, 0, sky - 1, width, waterHeight, t, pan, true)
  if (wide) {
    const hx = width * flightX(t), hy = flightY(t, fh, unit), water = fh * .81
    const strength = clamp(1 - (water - hy) / fh * .75, .2, 1)
    rotorWash(c, hx, surfaceY(hx, water), unit, t, strength, width * FLYBY_SPEED / unit)
    helicopter(c, images.transport, hx, hy, unit, t, squad, images.fighterTurns, t)
    for (const [i, p] of squad.entries()) {
      const exit = dropTime(i), age = t - exit
      if (age < 0) continue
      const level = water + i * unit * 3.1
      const hipAboveWater = unit*fuselageScale*passengerScale*30
      if (age < DROP_DURATION) {
        const a = age / DROP_DURATION, offset = seatOffset(i,squad.length,unit,exit)
        const x = width*dropX(i,a) + offset.x*(1-a*a)
        const startY = flightY(exit,fh,unit) + offset.y
        const y = startY + (surfaceY(x,level) - hipAboveWater - startY)*a*a - Math.sin(Math.PI*a)*unit*4
        jumper(c,p.fighter,x,y,unit,i,t,a,images.fighterTurns)
      } else {
        const swim = age - DROP_DURATION, entryX = width * dropX(i, 1), entryY = surfaceY(entryX, level)
        const x = entryX + unit * (swim * 13 + 6 * (1 - Math.exp(-swim * 7)))
        if (swim < .16) {
          c.save(); c.beginPath(); c.rect(0, 0, width, entryY); c.clip()
          jumper(c,p.fighter,x,entryY - hipAboveWater + unit*50*swim/.16,unit,i,t,1,images.fighterTurns)
          c.restore()
        }
        if (swim >= .12) {
          const submerged = 22 * Math.max(0, 1 - (swim - .12) / .20)
          swimmer(c, images.swimmers, p.fighter, x, surfaceY(x, level), unit * .69, swim + i * .32, submerged)
        }
        splash(c, entryX, entryY, unit, swim)
      }
    }
  } else {
    const progress = close ? (t - 3.85) / 3.3 : (t - 7.15) / 2.85
    if (!close) {
      const sandTop = fh * (1.23 - progress * .12)
      c.save()
      c.transform(1, -fh * .4 / width, 0, 1, 0, sandTop)
      paintSand(c, images.sand, width, fh * .65)
      c.restore()
    }
    for (let i = squad.length - 1; i >= 0; i--) {
      const row = i % 2, group = Math.floor(i / 2)
      const x = close ? width * (.49 + progress * .14 - row * .25 + group * .17) : width * (.31 + progress * .40 - row * .17 - group * .09)
      const y = surfaceY(x, fh * ((close ? .83 : .82) - row * .15 - group * .11))
      const size = unit * (close ? 3.5 - row * .92 - group * .48 : 1.8 - row * .36 - group * .21)
      swimmer(c, images.swimmers, squad[i].fighter, x, y, size, t * (1.13 + i * .027) + i * .31)
    }
  }
  const fade = Math.max(0, longFlight ? 0 : 1 - clock / .26, (clock - 9.77) / .23)
  if (fade > 0) { c.fillStyle = 'rgba(12,22,22,' + clamp(fade, 0, 1) + ')'; c.fillRect(0, 0, width, fh) }
  c.restore()
}
