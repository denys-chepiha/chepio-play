// Core
import assert from 'node:assert/strict'
import test from 'node:test'
// Domain
import { freeAt } from '../src/geometry.js'
import { createMission, neutralInput, stepMission } from '../src/mission.js'
// Services
import Room from '../network/Room.js'
import GuestSession from '../src/GuestSession.js'
// Consts
import { COVERS, FIGHTERS, MAGAZINE, STEP } from '../src/island.js'

const roster = [{ id: 'host', fighter: 'amber' }, { id: 'guest', fighter: 'reef' }]
const input = changes => ({ ...neutralInput(), ...changes })
const close = (a, b) => assert.ok(Math.abs(a - b) < .02, a + ' vs ' + b)

test('a guest moves, turns and shows recoil on the first frame and sends a short trigger press once', () => {
  const state = createMission(roster), packets = [], guest = new GuestSession('guest', 1, p => packets.push(p))
  const start = structuredClone(state)
  guest.receive(state, undefined, 0)
  const dt = STEP / 2
  const scene = guest.frame(input({ mx: 2, angle: 1.3, fire: true }), dt, 1000 * dt)
  const p = scene.players[1]
  close(p.x, start.players[1].x + dt * FIGHTERS.reef.speed)
  assert.equal(p.angle, 1.3)
  assert.equal(p.ammo, MAGAZINE - 1)
  assert.ok(p.flash > 0)
  assert.equal(scene.shots, 0)
  guest.frame(input({ mx: 1 }), dt, 2000 * dt)
  guest.frame(input({ mx: 1 }), STEP, 4000 * dt)
  assert.deepEqual(packets.map(p => p.fire), [true, false])
  assert.equal(packets[0].mx, 1)
  assert.deepEqual(state, start)
  guest.stop()
  assert.equal(packets.at(-1).mx, 0)
  assert.ok(packets.at(-1).seq > packets.at(-2).seq)
})

test('a guest and its room both reject rear fire on the move and fire after turning in place', t => {
  const room = new Room('ABCDEF')
  t.after(() => room.close())
  for (const { fighter } of roster) room.join({ addEventListener() {}, send() {}, close() {} }, fighter)
  const [host, member] = [...room.members.values()]
  room.receive(host, JSON.stringify({ type: 'start' }))
  const guest = new GuestSession(member.id, room.round, packet => room.receive(member, JSON.stringify(packet)))
  guest.receive(structuredClone(room.state), undefined, 0)
  const confirmed = room.state.players[1]
  for (let tick = 1; tick <= 15; tick++) {
    const now = tick * STEP * 1000
    const moving = tick <= 8
    guest.frame(input({ mx: Number(moving), angle: Math.PI, fire: true }), STEP, now)
    room.tick()
    close(guest.displayed.angle, confirmed.angle)
    assert.equal(guest.displayed.ammo, confirmed.ammo)
    if (moving || confirmed.pivoting) {
      assert.equal(confirmed.ammo, MAGAZINE)
      assert.equal(room.state.shots, 0)
    }
    guest.receive(structuredClone(room.state), member.ack, now)
  }
  assert.equal(confirmed.ammo, MAGAZINE - 1)
  assert.equal(room.state.shots, 1)
  assert.equal(room.state.events.find(e => e.owner === member.id).facing, Math.PI)
})

test('a delayed cover acknowledgement preserves a pending vault and a confirmed vault only runs once', () => {
  const state = createMission(roster), packets = [], guest = new GuestSession('guest', 1, p => packets.push(p))
  guest.receive(structuredClone(state), undefined, 0)
  assert.equal(guest.frame(input({ cover: true }), STEP, 34).players[1].cover.index, 0)
  const vault = guest.frame(input({ jump: true }), STEP, 67).players[1]
  assert.ok(vault.jump && vault.x > vault.jump.fromX)
  let received
  for (const packet of packets) {
    stepMission(state, { guest: packet })
    received = structuredClone(state)
    guest.receive(received, { seq: packet.seq, tick: state.tick }, 70 + state.tick * 34)
    const reconciled = guest.frame(input(), 0, 70 + state.tick * 34).players[1]
    close(reconciled.x, vault.x)
    close(reconciled.jump.progress, vault.jump.progress)
  }
  for (let i = 0; i < 13; i++) guest.frame(input(), STEP, 150 + i * STEP * 1000)
  assert.equal(guest.displayed.jump, null)
  assert.ok(guest.displayed.x > COVERS[0].x + COVERS[0].w && freeAt(guest.displayed.x, guest.displayed.y))
  assert.deepEqual(received, state)
})

test('releasing movement between two room ticks holds the position drawn on the preceding frame', () => {
  const guest = new GuestSession('guest', 1, () => {})
  guest.receive(createMission(roster), undefined, 0)
  const moving = guest.frame(input({ my: 1 }), .012, 12).players[1]
  const stopped = guest.frame(input(), .010, 22).players[1]
  const nextTick = guest.frame(input(), .015, 37).players[1]
  close(stopped.y, moving.y)
  close(nextTick.y, moving.y)
})

test('a guest on a 400 ms round trip reconciles at cover and sees continuous teammate motion through jitter', t => {
  let now = 0, guest
  t.mock.method(Date, 'now', () => Math.round(now))
  const room = new Room('ABCDEF'), upstream = [], downstream = []
  t.after(() => room.close())
  function link(queue) {
    const jitter = [0, 20, -15, 25, -20]
    let count = 0
    return data => queue.push({ data, at: Math.max(now + 200 + jitter[count++ % jitter.length], queue.at(-1)?.at ?? 0) })
  }
  const send = link(upstream), receive = link(downstream)
  const socket = deliver => ({ addEventListener() {}, close() {}, send: raw => deliver(JSON.parse(raw)) })
  room.join(socket(() => {}), 'amber')
  room.join(socket(m => {
    if (m.type === 'welcome') guest = new GuestSession(m.id, 1, send)
    if (m.type === 'state') receive(m)
  }), 'reef')
  const [host, member] = [...room.members.values()]
  room.receive(host, JSON.stringify({ type: 'start' }))
  clearInterval(room.timer)
  let lastRemoteY, packets = 0, firstMove = 0
  for (let frame = 0; frame < 300; frame++) {
    now = frame * 1000 / 60
    while (upstream[0]?.at <= now) { room.receive(member, JSON.stringify(upstream.shift().data)); packets++ }
    if (frame % 10 === 0) room.receive(host, JSON.stringify({ type: 'input', mx: 0, my: Number(frame >= 30 && frame < 110), angle: 0 }))
    if (frame && frame % 2 === 0) room.tick()
    while (downstream[0]?.at <= now) {
      const m = downstream.shift().data
      guest.receive(m.state, m.inputAcks[member.id], now)
    }
    if (!guest.latest) continue
    const move = { mx: Number(frame >= 45 && frame < 105), my: Number(frame >= 125 && frame < 160) }
    const [remote, local] = guest.frame(input(move), 1 / 60, now).players
    if (frame === 45) firstMove = local.x - room.state.players[1].x
    assert.ok(freeAt(local.x, local.y))
    if (frame === 102) assert.ok(local.x > COVERS[0].x - 22 && local.x < COVERS[0].x)
    if (frame >= 64 && frame < 119) {
      const step = remote.y - lastRemoteY
      assert.ok(step > 2 && step < 4, 'remote movement per frame: ' + step)
    }
    lastRemoteY = remote.y
  }
  assert.ok(firstMove > 1)
  close(guest.displayed.x, room.state.players[1].x)
  close(guest.displayed.y, room.state.players[1].y)
  assert.ok(packets < 35, 'held and idle controls sent ' + packets + ' packets in five seconds')
})

test('a direct slot tap survives partial prediction and the room applies the latest choice once', t => {
  const room=new Room('ABCDEF')
  t.after(()=>room.close())
  for(const fighter of ['amber','reef']) room.join({addEventListener(){},send(){},close(){}},fighter)
  const [host, member]=[...room.members.values()]
  room.receive(host,JSON.stringify({type:'start'}))
  const send=packet=>room.receive(member,JSON.stringify(packet))
  const guest=new GuestSession(member.id,room.round,send)
  guest.receive(structuredClone(room.state),undefined,0)
  const dt=STEP/3
  guest.frame(input({equip:'pistol'}),dt,10)
  guest.frame(input({equip:'knife',crawl:true}),dt,22)
  assert.equal(guest.displayed.weapon,'knife')
  guest.frame(input(),dt,34)
  assert.deepEqual([member.input.equip,member.input.crawl],['knife',true])
  send({...input({equip:'pulse'}),type:'input',round:room.round,seq:2})
  send({...input({equip:'unknown'}),type:'input',round:room.round,seq:3})
  room.tick(); room.tick()
  assert.deepEqual(room.state.players.map(p=>[p.weapon,p.prone]),[['rifle',false],['pulse',true]])
  assert.equal(member.input.equip,null)
})
