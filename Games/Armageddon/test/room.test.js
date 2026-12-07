// Core
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
// Services
import Room from '../network/Room.js'
// Adapters
import localRooms from '../network/localRooms.js'
// Consts
import { ROOM_PATH, validCode } from '../network/protocol.js'
import { BRIEFING_DURATION } from '../src/island.js'

function probe(url) {
  const socket = new WebSocket(url), received = [], listeners = new Set()
  function record(message) {
    received.push(message)
    for (const listener of listeners) listener(message)
  }
  socket.addEventListener('message', e => record(JSON.parse(e.data)))
  socket.addEventListener('close', e => record({ type: 'closed', code: e.code }))
  return {
    socket,
    send: data => socket.send(JSON.stringify(data)),
    until(check) {
      const saved = received.findLast(check)
      if (saved) return Promise.resolve(saved)
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          listeners.delete(next)
          reject(new Error('Timed out waiting for ' + check + '. Last packets: ' + received.map(m => m.type).slice(-8)))
        }, 4500)
        const next = m => {
          if (!check(m)) return
          clearTimeout(timer); listeners.delete(next); resolve(m)
        }
        listeners.add(next)
      })
    }
  }
}

test('four sockets share one mission, reserve fighters, enforce room capacity and transfer leadership', { timeout: 22000 }, async t => {
  let base = process.env.ARMAGEDDON_TEST_ORIGIN
  if (!base) {
    const server = createServer()
    localRooms(server); server.listen(0, '127.0.0.1'); await once(server, 'listening')
    base = 'ws://127.0.0.1:' + server.address().port
    t.after(() => server.close())
  }
  const peers = []
  const join = key => { const p = probe(base + ROOM_PATH + key + '?fighter=amber'); peers.push(p); return p }
  t.after(() => { for (const p of peers) if (p.socket.readyState < 2) p.socket.close() })
  const host = join('new'), welcome = await host.until(m => m.type === 'welcome')
  assert.ok(validCode(welcome.code))
  const guests = []
  for (let i = 0; i < 3; i++) {
    const guest = join(welcome.code); await guest.until(m => m.type === 'welcome'); guests.push(guest)
  }
  const lobby = await host.until(m => m.type === 'roster' && m.members.length === 4)
  assert.equal(new Set(lobby.members.map(p => p.fighter)).size, 4)
  assert.equal(lobby.host, welcome.id)
  const full = join(welcome.code)
  assert.equal((await full.until(m => m.type === 'closed')).code, 4002)
  guests[0].send({ type: 'start' })
  const stillFull = join(welcome.code)
  assert.equal((await stillFull.until(m => m.type === 'closed')).code, 4002)
  host.send({ type: 'start' })
  const states = await Promise.all([host, ...guests].map(p => p.until(m => m.type === 'state')))
  assert.deepEqual(states[0], states[3])
  const first = states[0].state.players.find(p => p.id === welcome.id)
  host.send({ type: 'input', mx: 0, my: 1, angle: 1, fire: true })
  const moved = m => m.type === 'state' && m.state.players.find(p => p.id === welcome.id)?.y > first.y + 3 && m.state.shots > 0
  await Promise.all([host, guests[0], guests[2]].map(p => p.until(moved)))
  const guestId = lobby.members[1].id, guestY = states[0].state.players.find(p => p.id === guestId).y
  guests[0].send({ type: 'input', round: states[0].round, seq: 1, mx: 0, my: -1, angle: -1 })
  const acknowledged = m => m.type === 'state' && m.inputAcks?.[guestId]?.seq === 1
  for (const packet of await Promise.all([host, guests[0]].map(p => p.until(acknowledged)))) {
    assert.ok(packet.inputAcks[guestId].tick > 0 && packet.inputAcks[guestId].tick <= packet.state.tick)
    assert.ok(packet.state.players.find(p => p.id === guestId).y < guestY)
    assert.equal(packet.inputAcks[welcome.id], undefined)
  }
  const late = join(welcome.code)
  assert.equal((await late.until(m => m.type === 'closed')).code, 4003)
  host.socket.close()
  const transfer = await guests[0].until(m => m.type === 'roster' && m.playing && m.members.length === 3)
  assert.equal(transfer.host, lobby.members[1].id)
  await guests[2].until(m => m.type === 'state' && !m.state.players.some(p => p.id === welcome.id))
  for (const guest of guests) guest.socket.close()
  await Promise.all(guests.map(g => g.until(m => m.type === 'closed')))
  const expired = join(welcome.code)
  assert.equal((await expired.until(m => m.type === 'closed')).code, 4001)
})

test('a short guest trigger press fires once and late inputs from a finished mission cannot move the next fighter', t => {
  const room = new Room('ABCDEF')
  t.after(() => room.close())
  for (const fighter of ['amber', 'reef']) room.join({ addEventListener() {}, send() {}, close() {} }, fighter)
  const [host, guest] = [...room.members.values()]
  const start = () => room.receive(host, JSON.stringify({ type: 'start' }))
  const control = (round, seq, changes) => room.receive(guest, JSON.stringify({ type: 'input', round, seq, mx: 0, my: 0, angle: 0, ...changes }))
  start()
  const first = room.round
  control(first, 9, { fire: true }); control(first, 10, { fire: false }); control(first, 9, { cover: true })
  room.tick()
  assert.equal(room.state.shots, 1)
  assert.equal(room.state.players[1].cover, null)
  for (let i = 0; i < 10; i++) room.tick()
  assert.equal(room.state.shots, 1)
  room.state.phase = 'won'
  room.tick()
  room.receive(host, JSON.stringify({ type: 'again' }))
  start()
  const p = room.state.players[1], startY = p.y
  control(first, 11, { my: 1, fire: true })
  room.tick()
  assert.equal(p.y, startY)
  assert.equal(room.state.shots, 0)
  control(room.round, 1, { my: -1 })
  room.tick()
  assert.ok(p.y < startY)
})

test('a shared landing protects the squad, and an acknowledged weapon press changes only its owner', t => {
  const room = new Room('ABCDEF')
  t.after(() => room.close())
  for (const fighter of ['amber','reef']) room.join({ addEventListener() {}, send() {}, close() {} },fighter)
  const [host,guest] = [...room.members.values()]
  const send = (member,message) => room.receive(member,JSON.stringify(message))
  send(host,{ type:'start', landing:true })
  const round = room.round
  const press = { type:'input', round,seq:1,mx:1,my:0,angle:0,swap:true }
  send(guest,press); room.tick()
  send(guest,{type:'land',round}); send(host,{type:'land',round:round-1})
  assert.equal(room.state.phase,'landing')
  assert.equal(guest.ack,null)
  send(host,{type:'land',round})
  assert.equal(room.state.phase,'beach')
  send(guest,press); send(guest,press); room.tick(); room.tick()
  assert.deepEqual(room.state.players.map(p=>p.weapon),['rifle','pistol'])
  assert.equal(guest.ack.seq,1)
})

test('every lobby launch shares the briefing and only the host can retry a lost round at the drop', t => {
  const room = new Room('ABCDEF')
  t.after(() => room.close())
  const socket = () => ({ addEventListener() {}, send() {}, close() {} })
  room.join(socket(), 'amber')
  room.join(socket(), 'reef')
  const [host, guest] = [...room.members.values()]
  const send = (member, type, round = room.round) => room.receive(member, JSON.stringify({ type, round, landing: true }))
  send(host, 'start')
  assert.equal(room.state.briefing, true)
  send(guest, 'skipBriefing')
  send(host, 'skipBriefing', room.round - 1)
  assert.equal(room.state.time, 0)
  send(host, 'skipBriefing')
  send(host, 'skipBriefing')
  assert.equal(room.state.time, BRIEFING_DURATION)
  assert.equal(room.state.phase, 'landing')
  send(host, 'land')
  assert.equal(room.state.phase, 'beach')
  const first = room.round
  send(host,'retry')
  assert.equal(room.round,first)
  room.state.players.forEach(p => { p.hp = 0 })
  room.tick()
  assert.equal(room.state.phase,'lost')
  send(guest,'retry'); send(host,'retry',first-1)
  assert.equal(room.round,first)
  send(host,'retry'); send(host,'retry',first)
  assert.equal(room.round,first+1)
  assert.equal(room.state.time,0)
  assert.equal(room.state.briefing, false)
  assert.equal(room.state.phase, 'landing')
  send(host,'land')
  room.state.phase = 'won'
  room.tick()
  send(host,'again'); send(host,'start')
  assert.equal(room.state.briefing,true)
  assert.equal(room.state.phase,'landing')
})
