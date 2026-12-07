// Domain
import smoothFrame from './smoothFrame.js'
// Consts
import { STEP, clamp } from './island.js'

const SNAPSHOT_SPAN = 2 * STEP

export default class SnapshotBuffer {
  frames = []
  jitter = 0

  push(state, now) {
    const last = this.frames.at(-1)
    if (!last || state.time - last.time > .5 || now - this.receivedAt > 500) {
      this.frames.length = 0
      this.jitter = 0
      this.time = state.time - SNAPSHOT_SPAN
    } else {
      const gap = (now - this.receivedAt) / 1000
      this.jitter += (Math.abs(gap - (state.time - last.time)) - this.jitter) * .2
    }
    this.receivedAt = now
    this.frames.push(state)
    if (this.frames.length > 8) this.frames.shift()
  }

  sample(now, dt, local) {
    const frames = this.frames, latest = frames.at(-1)
    if (latest.phase === 'won' || latest.phase === 'lost') return latest
    const delay = SNAPSHOT_SPAN + Math.min(.09, 2 * this.jitter)
    const target = latest.time + (now - this.receivedAt) / 1000 - delay
    // Ease playback speed as packets bunch up or arrive late. Room time only advances.
    const drift = target - (this.time + dt)
    const speed = clamp(1 + drift * 4, .85, 1.15)
    this.time = Math.min(latest.time, drift > .35 ? target : this.time + dt * speed)
    while (frames.length > 1 && frames[1].time <= this.time) frames.shift()
    const first = frames[0]
    return smoothFrame(first, frames[1] || first, this.time - first.time, local)
  }
}
