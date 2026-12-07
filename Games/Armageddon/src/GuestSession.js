// Domain
import SnapshotBuffer from './SnapshotBuffer.js'
import { freeAt } from './geometry.js'
import { neutralInput, stepFighter } from './mission.js'
// Consts
import { ACTIONS } from '../network/protocol.js'
import { STEP, clamp } from './island.js'

const HEARTBEAT_TICKS = 6
const HISTORY_TICKS = 45
const TIME_EPSILON = 1e-7
const BUTTONS = [...ACTIONS, 'fire']
const copyFighter = p => ({ ...p, jump: p.jump && { ...p.jump } })

export default class GuestSession {
  constructor(id, round, send) {
    this.id = id
    this.round = round
    this.send = send
    this.snapshots = new SnapshotBuffer()
    this.history = []
    this.partial = []
    this.pressed = new Set()
    this.seq = 0
    this.clearPrediction()
  }

  clearPrediction() {
    this.history.length = 0
    this.partial.length = 0
    this.equip = null
    this.pressed.clear()
    this.remainder = 0
    this.offsetX = 0
    this.offsetY = 0
    this.lastSent = null
  }

  receive(state, ack, now) {
    if (this.latest && state.tick <= this.latest.tick) return
    const gap = this.latest ? now - this.snapshots.receivedAt : 0
    this.snapshots.push(state, now)
    this.latest = state
    const authoritative = state.players.find(p => p.id === this.id)
    if (!authoritative) return
    const base = copyFighter(authoritative)
    if (!this.player || this.player.hp <= 0 || base.hp <= 0 || gap > 500 || state.phase === 'won' || state.phase === 'lost') {
      this.clearPrediction()
      this.displayed = base
    } else {
      if (ack) {
        // The room repeats held controls between packets. Keep the next unacknowledged change.
        const next = this.history.find(step => step.sent && step.seq > ack.seq)
        const through = Math.min(ack.seq + state.tick - ack.tick, next ? next.seq - 1 : this.seq)
        this.history = this.history.filter(step => step.seq > through)
      }
      for (const step of this.history) stepFighter(base, step.input, STEP)
      for (const sample of this.partial) stepFighter(base, sample.input, sample.dt)
      this.offsetX += this.player.x - base.x
      this.offsetY += this.player.y - base.y
      if (base.cover || base.jump || base.tower != null || this.player.cover || this.player.jump || this.player.tower != null || Math.hypot(this.offsetX, this.offsetY) > 36) {
        this.offsetX = 0; this.offsetY = 0
      }
    }
    this.player = base
  }

  transmit(input) {
    this.lastSent = { type: 'input', ...input, round: this.round, seq: this.seq }
    this.send(this.lastSent)
  }

  needsPacket(input) {
    const last = this.lastSent
    return !last || this.seq - last.seq >= HEARTBEAT_TICKS || Boolean(input.equip) || ACTIONS.some(key => input[key])
      || input.fire !== last.fire || input.mx !== last.mx || input.my !== last.my || input.headTarget !== last.headTarget
      || Math.abs(input.angle - last.angle) > .01 || Math.abs(input.reach - last.reach) > 2
  }

  stop() {
    const input = { ...neutralInput(), angle: this.displayed?.angle ?? 0 }
    this.clearPrediction()
    this.seq++
    this.transmit(input)
    this.player = copyFighter(this.latest.players.find(p => p.id === this.id))
    this.displayed = this.player
  }

  finishTick(sample) {
    const command = { ...sample, equip: this.equip }
    const press = !sample.fire && this.partial.find(part => part.input.fire)?.input
    if (press) Object.assign(command, { angle: press.angle, reach: press.reach, headTarget: press.headTarget })
    for (const key of this.pressed) command[key] = true
    this.seq++
    const sent = this.needsPacket(command)
    if (sent) this.transmit(command)
    this.equip = null
    this.history.push({ seq: this.seq, input: command, sent })
    if (this.history.length > HISTORY_TICKS) this.history.shift()
    this.pressed.clear()
    this.partial.length = 0
    this.remainder = 0
  }

  predict(input, dt) {
    let sample = { ...input, mx: clamp(input.mx, -1, 1), my: clamp(input.my, -1, 1) }
    this.equip = sample.equip || this.equip
    for (const key of BUTTONS) if (sample[key]) this.pressed.add(key)
    let remaining = dt
    while (remaining > TIME_EPSILON) {
      const span = Math.min(remaining, STEP - this.remainder)
      stepFighter(this.player, sample, span)
      remaining -= span
      this.remainder += span
      if (this.remainder >= STEP - TIME_EPSILON) this.finishTick(sample)
      else this.partial.push({ input: sample, dt: span })
      if (remaining > TIME_EPSILON) {
        sample = { ...sample, equip: null }
        for (const action of ACTIONS) sample[action] = false
      }
    }
    const pose = copyFighter(this.player)
    const decay = Math.exp(-dt * 14)
    this.offsetX *= decay; this.offsetY *= decay
    if (Math.abs(this.offsetX) + Math.abs(this.offsetY) < .01) {
      this.offsetX = 0; this.offsetY = 0
    } else if (!pose.cover && !pose.jump && pose.tower == null && freeAt(pose.x + this.offsetX, pose.y + this.offsetY)) {
      pose.x += this.offsetX; pose.y += this.offsetY
    }
    this.displayed = pose
  }

  frame(input, dt, now) {
    if (input && this.player?.hp > 0 && now - this.snapshots.receivedAt <= 500) this.predict(input, dt)
    else if (!input) this.displayed = this.latest.players.find(p => p.id === this.id)
    return this.snapshots.sample(now, dt, this.displayed)
  }
}
