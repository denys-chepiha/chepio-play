// Domain
import { createMission, finishLanding, neutralInput, skipBriefing, stepMission } from '../src/mission.js'
import { ACTIONS, parseInput } from './protocol.js'
// Consts
import { FIGHTER_IDS, STEP } from '../src/island.js'

const LIFETIME = 20 * 60 * 1000

export default class Room {
  constructor(code, onEmpty = () => {}) {
    this.code = code
    this.onEmpty = onEmpty
    this.members = new Map()
    this.host = null
    this.state = null
    this.round = 0
    this.timer = null
    this.expiry = setTimeout(() => this.close(), LIFETIME)
  }

  join(socket, preferred) {
    if (this.state) { socket.close(4003, 'started'); return }
    if (this.members.size === 4) { socket.close(4002, 'full'); return }
    const available = FIGHTER_IDS.filter(id => ![...this.members.values()].some(p => p.fighter === id))
    const fighter = available.includes(preferred) ? preferred : available[0]
    const id = crypto.randomUUID().slice(0, 12)
    const member = { id, fighter, socket, input: neutralInput(), lastInput: 0, inputSeq: 0, ack: null,
      firePressed: false, rateStart: Date.now(), messages: 0 }
    this.members.set(id, member)
    this.host ??= id
    socket.addEventListener('message', event => this.receive(member, event.data))
    socket.addEventListener('close', () => this.leave(id))
    socket.addEventListener('error', () => this.leave(id))
    this.send(member, JSON.stringify({ type: 'welcome', id, code: this.code }))
    this.lobby()
  }

  roster() {
    return [...this.members.values()].map(({ id, fighter }) => ({ id, fighter }))
  }

  send(member, text) {
    try { member.socket.send(text) } catch { this.leave(member.id) }
  }

  broadcast(packet) {
    const text = JSON.stringify(packet)
    for (const member of this.members.values()) this.send(member, text)
  }

  lobby() {
    this.broadcast({ type: 'roster', host: this.host, members: this.roster(), playing: Boolean(this.state) })
  }

  broadcastState() {
    const inputAcks = {}
    for (const member of this.members.values()) if (member.ack) inputAcks[member.id] = member.ack
    this.broadcast({ type: 'state', state: this.state, round: this.round, inputAcks })
  }

  startRound(landing, briefing) {
    clearInterval(this.timer)
    for (const p of this.members.values()) {
      p.input = neutralInput(); p.inputSeq = 0; p.ack = null; p.firePressed = false; p.lastInput = 0
    }
    this.round++
    this.state = createMission(this.roster(), landing, briefing)
    this.broadcastState()
    this.timer = setInterval(() => this.tick(), STEP * 1000)
  }

  receive(member, raw) {
    if (!this.members.has(member.id)) return
    if (typeof raw !== 'string' || raw.length > 768) { member.socket.close(1009, 'size'); return }
    const now = Date.now()
    if (now - member.rateStart >= 1000) { member.messages = 0; member.rateStart = now }
    if (++member.messages > 70) { member.socket.close(1008, 'rate'); return }
    let m
    try { m = JSON.parse(raw) } catch { return }
    if (!m || typeof m !== 'object') return
    if (m.type === 'select' && !this.state && FIGHTER_IDS.includes(m.fighter)) {
      if (![...this.members.values()].some(p => p.id !== member.id && p.fighter === m.fighter)) member.fighter = m.fighter
      this.lobby()
    } else if (m.type === 'start' && !this.state && member.id === this.host) {
      this.startRound(m.landing === true, true)
    } else if (m.type === 'retry' && member.id === this.host && this.state?.phase === 'lost' && m.round === this.round) {
      this.startRound(true, false)
    } else if ((m.type === 'land' || m.type === 'skipBriefing') && this.state?.phase === 'landing' && member.id === this.host && m.round === this.round) {
      if (m.type === 'skipBriefing') skipBriefing(this.state)
      else finishLanding(this.state)
      this.broadcastState()
    } else if (m.type === 'input' && this.state && this.state.phase !== 'landing') {
      const input = parseInput(m)
      if (!input) return
      if (m.seq !== undefined) {
        if (m.round !== this.round || !Number.isSafeInteger(m.seq) || m.seq <= member.inputSeq) return
        member.inputSeq = m.seq
        if (input.fire && !member.input.fire && !member.firePressed) member.firePressed = input
      }
      for (const action of ACTIONS) input[action] ||= member.input[action]
      input.equip ??= member.input.equip
      member.input = input
      member.lastInput = now
    } else if (m.type === 'again' && member.id === this.host && ['won', 'lost'].includes(this.state?.phase)) {
      this.state = null
      this.lobby()
    }
  }

  tick() {
    if (!this.state) return
    const inputs = {}, now = Date.now()
    for (const member of this.members.values()) {
      if (now - member.lastInput > 400) {
        member.input = { ...neutralInput(), angle: member.input.angle }
        member.firePressed = false
      }
      const press = member.firePressed
      inputs[member.id] = press && !member.input.fire
        ? { ...member.input, fire: true, angle: press.angle, reach: press.reach, headTarget: press.headTarget }
        : member.input
    }
    stepMission(this.state, inputs)
    for (const member of this.members.values()) {
      for (const action of ACTIONS) member.input[action] = false
      member.input.equip = null
      member.firePressed = false
      if (member.inputSeq && member.ack?.seq !== member.inputSeq) {
        member.ack = { seq: member.inputSeq, tick: this.state.tick }
      }
    }
    const done = ['won', 'lost'].includes(this.state.phase)
    if (done || this.state.tick % 2 === 0) this.broadcastState()
    if (done) { clearInterval(this.timer); this.timer = null }
  }

  leave(id) {
    if (!this.members.delete(id)) return
    if (!this.members.size) { this.close(); return }
    if (this.host === id) this.host = this.members.keys().next().value
    if (this.state) this.state.players = this.state.players.filter(p => p.id !== id)
    this.lobby()
  }

  close() {
    clearInterval(this.timer)
    clearTimeout(this.expiry)
    const peers = [...this.members.values()]
    this.members.clear()
    this.state = null
    for (const { socket } of peers) {
      try { socket.close(4004, 'expired') } catch { /* The peer may already be gone. */ }
    }
    this.onEmpty()
  }
}
