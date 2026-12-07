// Consts
import { DROP_DURATION, clamp, dropTime, dropX, flightX, landingClock } from './island.js'

const RATE = 24000, TAU = Math.PI * 2
const durations = { surf: 7.2, rotor: TAU / 14 * 10, rifle: .32, mp5: .16, pistol: .19, step: .15, crawl: .20,
  splash: .42, pulse: .48, swipe: .19, grab: .22, down: .22, skill: .28 }
const gunSounds = { rifle: 'mp5', pistol: 'pistol', guardRifle: 'rifle' }
const gunLevels = { mp5: .65, pistol: .53, rifle: .94 }
let ctx, master, bank, muted = false, lastEvent = 0, lastFilm = -1, audible = false
const loops = new Map(), feet = new Map(), oneShots = new Set()

// Each original sound is mixed once into a reusable mono sample, including the rotor blade passes.
export function makeSample(name) {
  const size = Math.ceil(durations[name] * RATE), data = new Float32Array(size)
  let seed = 41 + name.charCodeAt(0) * 389, slow = 0, mid = 0, last = 0
  for (let i = 0; i < size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1, white = noise - last
    last = noise; slow += .036*(noise-slow); mid += .23*(noise-mid)
    const t = i/RATE, u = i/size
    let sample
    if (name === 'surf') {
      const swell = (.5 - .5*Math.cos(TAU*u)) ** 1.65, backwash = (.5+.5*Math.sin(TAU*(u*2+.2)))**3
      sample = slow*(.58+swell*1.35) + mid*(.22+.65*swell) + white*(.010+.043*backwash)
    } else if (name === 'rotor') {
      const blade = (u*40)%1, push = Math.exp(-blade*8.6), turn = Math.sin(TAU*(u*10))
      const whump = Math.sin(TAU*(u*200) + turn*.48)*push
      const turbine = .042*Math.sin(TAU*u*1520 + .5*Math.sin(TAU*u*40)) + .074*Math.sin(TAU*u*370)
      sample = whump*(.50+.06*turn) + turbine + slow*(.6+push*1.4) + mid*(.13+push*.34)
    } else if (name === 'rifle') {
      const crack = Math.exp(-t*82), body = Math.exp(-t*23), echo = t>.073 ? Math.exp(-(t-.073)*34) : 0
      sample = crack*(white*.57+mid*.9) + body*(.59*Math.sin(TAU*(106*t-88*t*t)) + slow*.8) + echo*(mid*.53+white*.12)
    } else if (name === 'mp5') {
      const puff = Math.exp(-t*52), action = t > .032 ? Math.exp(-145*(t-.032)) : 0
      sample = puff*(.61*Math.sin(TAU*(158*t-370*t*t)) + 1.12*mid + .54*slow) + action*(.39*mid + .056*white)
    } else if (name === 'pistol') {
      const puff = Math.exp(-t*40), bolt = t>.048 ? Math.exp(-(t-.048)*135) : 0
      sample = puff*(.42*Math.sin(TAU*(126*t-205*t*t)) + .77*slow + .18*mid) + bolt*(.065*white+.23*mid)
    } else if (name === 'step' || name === 'crawl') {
      const sole = Math.sin(Math.PI*u)**2, grit = (.5+.5*Math.sin(t*143+.8*Math.sin(t*97)))**2
      sample = sole*(.11*Math.sin(TAU*(63*t-65*t*t)) + slow*.65 + mid*(.13+.28*grit)) * (name==='crawl' ? .61 : 1)
    } else if (name === 'splash') {
      sample = Math.exp(-t*8)*(slow*1.25+mid*.9+white*.14)*(.65+.35*Math.cos(t*37))
    } else if (name === 'pulse' || name === 'skill') {
      sample = Math.exp(-t*8)*(.44*Math.sin(TAU*(190*t+420*t*t))+.3*slow+.1*mid)
    } else if (name === 'swipe') {
      sample = Math.sin(Math.PI*u)**2*(mid*.8+white*.09)
    } else {
      sample = Math.exp(-t*29)*(.32*Math.sin(TAU*74*t)+.85*slow+.19*mid)
    }
    const loop = name === 'surf' || name === 'rotor'
    const edge = loop ? 1 : Math.min(1, i / 18, (size-i-1) / 160)
    data[i] = Math.tanh(sample*edge)
  }
  if (name === 'surf' || name === 'rotor') {
    // Smooth only the seam, keeping the blade rhythm and the continuous wave cycle intact.
    const delta = data[size-1] - data[0]
    for (let i=0;i<96;i++) data[i] += delta*(1-i/96)
  }
  return data
}

export function wakeAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    if (!ctx) {
      ctx = new Audio()
      master = ctx.createGain(); master.gain.value = muted ? 0 : .82; master.connect(ctx.destination)
      bank = new Map()
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  } catch { /* A later user gesture can unlock audio on mobile. */ }
}

function voice(name, volume, pan = 0, loop = false, offset = 0, rate = 1) {
  if (!ctx || ctx.state !== 'running' || muted) return
  if (!bank.has(name)) {
    const data = makeSample(name), buf = ctx.createBuffer(1,data.length,RATE)
    buf.getChannelData(0).set(data); bank.set(name,buf)
  }
  const source=ctx.createBufferSource(), gain=ctx.createGain(), stereo=ctx.createStereoPanner?.()
  source.buffer=bank.get(name); source.loop=loop; source.playbackRate.value=rate
  source.connect(gain); gain.gain.value=volume
  if (stereo) { stereo.pan.value=pan; gain.connect(stereo); stereo.connect(master) }
  else gain.connect(master)
  if (!loop) oneShots.add(source)
  source.onended=()=>{ oneShots.delete(source); source.disconnect(); gain.disconnect(); stereo?.disconnect() }
  source.start(0,offset % source.buffer.duration)
  return {source,gain,stereo}
}

function loop(name, level, pan, t, rate = 1) {
  let track=loops.get(name)
  if (level <= 0) {
    if (track) { track.source.stop(); loops.delete(name) }
    return
  }
  if (!track) {
    track=voice(name,.0001,pan,true,t,rate)
    if (!track) return
    loops.set(name,track)
  }
  if (track.level !== level) { track.gain.gain.setTargetAtTime(level,ctx.currentTime,.075); track.level=level }
  if (track.stereo && track.pan !== pan) { track.stereo.pan.setTargetAtTime(pan,ctx.currentTime,.09); track.pan=pan }
  if (track.rate !== rate) { track.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.09); track.rate=rate }
}

export function quietField() {
  for (const track of loops.values()) track.source.stop()
  for (const source of oneShots) source.stop()
  loops.clear(); oneShots.clear(); feet.clear(); audible=false
  if (master) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0,ctx.currentTime,.016) }
}

export function muteAudio(value) {
  muted=value
  if (muted) quietField()
}

export function resetAudio() { quietField(); lastEvent=0; lastFilm=-1 }

export function soundField(state, ids, running) {
  const t=state.time, film=state.phase==='landing'
  const filmTime = film ? landingClock(state) : 0
  const canPlay=running && !muted && ctx?.state==='running'
  if (!canPlay) {
    if (audible) quietField()
    lastEvent=state.sequence; lastFilm=film ? filmTime : -1
    return
  }
  if (!audible) {
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(.82,ctx.currentTime,.025); audible=true
  }
  const listeners=state.players.filter(p=>ids.includes(p.id))
  const shore=film ? .54 : .24 + .16*(1-Math.min(1,(listeners[0]?.x || 0)/1000))
  loop('surf',shore,0,t)
  const cruising = film && filmTime < 0
  const aircraft = cruising ? .045 * Math.sin(t * .23) : flightX(filmTime) - .5
  const rotorLevel = cruising ? .69 : film && filmTime < 4.4 ? .88 * Math.exp(-2.2 * aircraft ** 2) * Math.min(1, 4.4 - filmTime) : 0
  loop('rotor', rotorLevel, clamp(aircraft * 1.8, -.95, .95), t, 1 - .09 * Math.tanh(aircraft * 3))
  if (film) {
    const count=Math.max(2,state.players.length)
    for (let i=0;i<count;i++) {
      const splash = dropTime(i) + DROP_DURATION
      if (lastFilm<splash && filmTime>=splash && filmTime-splash<.18) voice('splash',.44,dropX(i, 1) * 2 - 1)
    }
    lastFilm=filmTime; return
  }
  lastFilm=-1
  const gainAt=(x,y)=>{
    let best=Infinity, side=0
    for (const p of listeners) {
      const d=Math.hypot(x-p.x,y-p.y)
      if (d<best) { best=d; side=Math.max(-.84,Math.min(.84,(x-p.x)/430)) }
    }
    return [1/(1+best/340),side]
  }
  for (const p of state.players) {
    const prior=feet.get(p.id)
    if (prior && p.moving && !p.jump && p.hp>0) {
      const d=Math.hypot(p.x-prior.x,p.y-prior.y)
      if (d<32) prior.distance+=d
      if (prior.distance>=(p.prone ? 32 : 46)) {
        const [v,pan]=gainAt(p.x,p.y)
        voice(p.prone?'crawl':'step',v*.30,pan,false,0,prior.alternate?1.09:.94)
        prior.distance=0; prior.alternate=!prior.alternate
      }
    }
    if (prior) { prior.x=p.x; prior.y=p.y }
    else feet.set(p.id,{ x:p.x,y:p.y,distance:0,alternate:false })
  }
  for (const e of state.events) {
    if (e.id<=lastEvent) continue
    if (e.at>t+0.001) break
    lastEvent=e.id
    if (t-e.at>.38) continue
    const shot=Number.isFinite(e.fromX)
    const weapon = e.weapon ?? (e.quiet ? 'pistol' : e.owner?.startsWith('guard') ? 'guardRifle' : 'rifle')
    const name = shot ? gunSounds[weapon] : ['pulse','skill','swipe','grab','down'].includes(e.kind) ? e.kind : null
    if (!name) continue
    const [v,pan]=gainAt(e.fromX??e.x,e.fromY??e.y)
    const level = gunLevels[name] ?? .46
    voice(name, v * level, pan, false, 0, .98 + (e.id % 5) * .011)
  }
}
