// Domain
import { cases, careSite, floors, pediatricCases, wardsByCase } from './catalog.js'
import { makeTransport } from './transport.js'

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
    this.admissions = []
    this.transport = null
    this.liftFloor = 0
    this.journey = null
    this.service = null
    this.nextCall = 22
    this.serial = 0
    this.caseDeck = []
    this.events = []
    this.book(0, 0, 3)
    this.book(4, 1, 4)
    this.book(16, 5, 8)
    this.book(12, 14, 5)
    this.dispatch()
  }

  get ended() { return this.elapsed >= SHIFT_SECONDS }
  get busy() {
    const run = this.transport
    return Boolean(run && run.age >= run.liftStart && run.age < run.liftEnd)
  }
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

  book(slot, condition, actor) {
    const serial = this.serial++
    const patience = serial === 0 ? 105 : 63 + Math.round(this.random() * 32)
    this.admissions.push({
      id: serial, slot, floor: Math.floor(slot / 4), room: Math.floor(slot / 2) % 2, bed: slot % 2,
      actor, condition, step: 0, patience, due: null
    })
  }

  spawn() {
    if (this.waiting().length + this.admissions.length + Number(this.transport?.kind === 'admission') >= 7) return
    const reserved = new Set([...this.queue, ...this.admissions].map(p => p.slot))
    if (this.transport?.patient) reserved.add(this.transport.patient.slot)
    const vacant = this.beds.flatMap((p,i) => !p && !reserved.has(i) ? [i] : [])
    const condition = this.nextCase()
    const request = cases[condition].id
    const unit = wardsByCase[request]
    const childBeds = vacant.filter(slot => slot === 16 || slot === 17)
    const child = childBeds.length > 0 && this.serial % 3 === 0 && pediatricCases.has(request)
    const choices = child ? childBeds : vacant.filter(slot => slot !== 16 && slot !== 17 && unit.includes(Math.floor(slot / 4)))
    if (!choices.length) return
    const actor = child ? 8 + Math.floor(this.serial / 3) % 2 : 3 + this.serial % 5
    this.book(choices[Math.floor(this.random() * choices.length)], condition, actor)
  }

  dispatch() {
    if (this.transport) return
    if (this.queue.length) this.transport = makeTransport('transfer', this.queue.shift())
    else if (this.admissions.length) this.transport = makeTransport('admission', this.admissions.shift())
  }

  moveTransport(dt) {
    const run = this.transport
    if (!run) return
    let nextAge = run.age + dt
    if (run.age <= run.liftStart && nextAge >= run.liftStart) {
      if (this.journey?.mode === 'lift') nextAge = run.liftStart
      else run.cabinFrom ??= this.liftFloor
    }
    if (run.liftStart !== Infinity && run.age < run.liftEnd && nextAge >= run.liftEnd) this.liftFloor = run.destination
    run.age = nextAge
    if (run.age < run.duration) return
    if (run.kind === 'admission') {
      const patient = run.patient
      patient.due = this.elapsed + patient.patience
      this.beds[patient.slot] = patient
      this.events.push({ type: 'admitted', patient })
    }
    this.transport = null
  }

  travel(target, mode) {
    if (this.ended || this.journey || this.service || this.room !== null || !Number.isInteger(target) || target < 0 || target >= floors.length || target === this.floor) return false
    const distance = Math.abs(target - this.floor)
    if (mode === 'stairs' ? distance !== 1 : mode !== 'lift' || this.busy) return false
    const call = Math.abs(this.liftFloor - this.floor) * .4
    const ride = 1.2 + distance * .52
    const duration = mode === 'stairs' ? 3.2 : call + 2 + ride
    this.journey = { target, origin: this.floor, cabinFrom: this.liftFloor, call, ride, mode, left: duration, duration }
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
        if (this.journey.mode === 'lift') this.liftFloor = this.floor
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
    this.moveTransport(dt)
    if (this.elapsed >= this.nextCall && !this.ended) {
      this.spawn()
      this.nextCall = this.elapsed + 13 + this.random() * 6
    }
    if (!this.ended) this.dispatch()
  }
}
