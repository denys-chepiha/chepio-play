// Domain
import { cases, careSite, floors, wardsByCase } from './catalog.js'

export const SHIFT_SECONDS = 300
const CAPACITY = floors.length * 4
const indexOfBed = (floor, room, bed) => floor * 4 + room * 2 + bed

export default class Shift {
  constructor(random = Math.random) {
    this.random = random
    this.elapsed = 0
    this.floor = 0
    this.room = null
    this.x = 50
    this.y = 90
    this.helped = 0
    this.transferred = 0
    this.score = 0
    this.beds = Array(CAPACITY).fill(null)
    this.queue = []
    this.transport = null
    this.journey = null
    this.service = null
    this.nextSurgery = 49
    this.nextCall = 15
    this.serial = 0
    this.caseDeck = []
    this.events = []
    this.addPatient(0, 0)
    this.addPatient(1, 1)
    this.addPatient(4, 2)
    this.addPatient(13, 3)
  }

  get ended() { return this.elapsed >= SHIFT_SECONDS }
  get busy() { return Boolean(this.transport && this.transport.age < this.transport.liftEnd) }
  get minutes() { return 480 + Math.floor(this.elapsed * 600 / SHIFT_SECONDS) }
  roomBeds(floor, room) { return this.beds.slice(indexOfBed(floor, room, 0), indexOfBed(floor, room, 0) + 2) }
  waiting(floor) { return this.beds.filter(p => p && (floor === undefined || p.floor === floor)) }

  nextCase() {
    if (!this.caseDeck.length) {
      this.caseDeck = cases.map((_, i) => i)
      for (let i = this.caseDeck.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1))
        ;[this.caseDeck[i], this.caseDeck[j]] = [this.caseDeck[j], this.caseDeck[i]]
      }
    }
    return this.caseDeck.pop()
  }

  addPatient(slot, caseId = this.nextCase()) {
    if (this.beds[slot]) return
    const serial = this.serial++
    const patience = serial === 0 ? 105 : 63 + Math.round(this.random() * 32)
    this.beds[slot] = {
      id: serial, slot, floor: Math.floor(slot / 4), room: Math.floor(slot / 2) % 2, bed: slot % 2,
      actor: 3 + serial % 5, condition: caseId, step: 0, patience, due: this.elapsed + patience
    }
  }

  spawn() {
    if (this.waiting().length >= 7) return
    const reserved = new Set(this.queue.map(p => p.slot))
    if (this.transport?.patient) reserved.add(this.transport.patient.slot)
    const vacant = this.beds.flatMap((p,i) => !p && !reserved.has(i) ? [i] : [])
    if (!vacant.length) return
    const condition = this.nextCase()
    const preferred = vacant.filter(slot => wardsByCase[cases[condition].id].includes(Math.floor(slot / 4)))
    const choices = preferred.length ? preferred : vacant
    this.addPatient(choices[Math.floor(this.random()*choices.length)], condition)
  }

  travel(target, mode) {
    if (this.ended || this.journey || this.service || this.room !== null || !Number.isInteger(target) || target < 0 || target >= floors.length || target === this.floor) return false
    const distance = Math.abs(target - this.floor)
    if (mode === 'stairs' ? distance !== 1 : mode !== 'lift' || this.busy) return false
    const duration = mode === 'stairs' ? 3.2 : 1.4 + distance * 0.48
    this.journey = { target, mode, left: duration, duration }
    return true
  }

  treat(id, tool, site) {
    const p = this.beds.find(p => p?.id === id)
    if (this.ended || !p || this.service || this.journey || p.floor !== this.floor || p.room !== this.room) return 'unavailable'
    if (cases[p.condition].steps[p.step] !== tool || careSite(p)!==site) return 'retry'
    const duration=tool==='water'?2.4:tool==='patch'?1.9:1.55
    this.service = { id, slot: p.slot, tool, site, left: duration, duration }
    return 'applied'
  }

  finishService() {
    const p = this.beds[this.service.slot]
    this.service = null
    if (!p) return
    p.step++
    if (p.step < cases[p.condition].steps.length) {
      p.due = Math.max(p.due, this.elapsed + 12)
      this.events.push({ type: 'nextStep', patient: p })
      return
    }
    this.beds[p.slot] = null
    this.helped++
    this.score += 10
    this.events.push({ type: 'helped', patient: p })
  }

  tick(delta) {
    if (this.ended || !Number.isFinite(delta) || delta <= 0) return
    const dt = Math.min(delta, SHIFT_SECONDS - this.elapsed)
    this.elapsed = Math.min(SHIFT_SECONDS, this.elapsed + dt)
    if (this.journey) {
      this.journey.left -= dt
      if (this.journey.left <= 0) {
        this.floor = this.journey.target
        this.x = this.journey.mode === 'stairs' ? 72 : 27
        this.y = 76
        this.journey = null
        this.events.push({ type: 'arrived' })
      }
    }
    if (this.service) {
      this.service.left -= dt
      if (this.service.left <= 0) this.finishService()
    }
    for (const p of this.beds) {
      if (!p || p.due > this.elapsed || this.service?.id === p.id) continue
      this.beds[p.slot] = null
      this.transferred++
      this.queue.push(p)
      this.events.push({ type: 'expired', patient: p })
    }
    if (this.transport) {
      this.transport.age += dt
      if (this.transport.age >= this.transport.duration) this.transport = null
    }
    if (!this.transport && this.journey?.mode !== 'lift') {
      if (this.queue.length) {
        const patient = this.queue.shift()
        this.transport = { kind: 'transfer', patient, age: 0, liftEnd: 8, duration: 13 }
      } else if (this.elapsed >= this.nextSurgery) {
        this.transport = { kind: 'surgery', age: 0, liftEnd: 9, duration: 9 }
        this.nextSurgery = this.elapsed + 65 + this.random() * 18
      }
    }
    if (this.elapsed >= this.nextCall && !this.ended) {
      this.spawn()
      this.nextCall = this.elapsed + 13 + this.random() * 6
    }
  }
}
