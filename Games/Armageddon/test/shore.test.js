// Core
import assert from 'node:assert/strict'
import test from 'node:test'
// Domain
import { actorScale, beltCamera, chestHeight, feetY, worldAim } from '../src/beltCamera.js'
import { clearPath, freeAt, nearLadder } from '../src/geometry.js'
import { createMission, gunAim, knifeContact, neutralInput, stepMission } from '../src/mission.js'
// Services
import Room from '../network/Room.js'
import GuestSession from '../src/GuestSession.js'
// Consts
import { FIGHTER_IDS, STEP, WATCHTOWERS, distance, ladderFoot } from '../src/island.js'

const roster = FIGHTER_IDS.map((fighter, i) => ({ id: 'p' + i, fighter }))
const input = changes => ({ ...neutralInput(), ...changes })
const act = (state, changes) => stepMission(state, { p0: input(changes) })

function moveTo(state, x, y) {
  const p = state.players[0]
  for (let i = 0; i < 480; i++) {
    const dx = x - p.x, dy = y - p.y, gap = Math.hypot(dx, dy)
    if (gap < 4) return
    act(state, { mx: dx/gap, my: dy/gap, angle: Math.atan2(dy, dx) })
  }
  assert.fail('Could not reach ' + x + ', ' + y)
}

test('a squad can approach the talking pair from the landing and finish both encounters quietly', () => {
  const state = createMission(roster), p = state.players[0]
  const pair = state.enemies.filter(guard => guard.sector === 'beach')
  assert.deepEqual(pair.map(guard => guard.idle), ['seated', 'smoking'])
  assert.ok(state.enemies.every(guard => guard.x > 950 && freeAt(guard.x, guard.y)))
  moveTo(state, 1100, p.y)
  assert.equal(p.hp, 100)
  act(state, { equip: 'knife' })
  moveTo(state, pair[0].x - 90, pair[0].y)
  act(state, { crawl: true })
  moveTo(state, pair[0].x - 32, pair[0].y)
  for (const [i, guard] of pair.entries()) {
    if (i) {
      moveTo(state, p.x, guard.y + 28)
      moveTo(state, guard.x - 24, guard.y + 28)
    }
    const angle = Math.atan2(guard.y - p.y, guard.x - p.x)
    for (let turn = 0; turn < 6; turn++) act(state, { angle })
    assert.ok(guard.idle)
    act(state, { angle, fire: true })
    assert.equal(p.grab?.target, guard.id)
    for (let tick = 0; tick < 25; tick++) act(state, { angle })
  }
  assert.deepEqual([state.phase, state.kills, state.shots, p.hp], ['station', 2, 0, 100])
})

test('each lookout occupies a reachable deck with separate ground and platform contact', () => {
  for (const [index, tower] of WATCHTOWERS.entries()) {
    const state = createMission(roster.slice(0, 1)), p = state.players[0]
    const guard = state.enemies.find(enemy => enemy.tower === index)
    const foot = ladderFoot(tower)
    Object.assign(p, foot)
    assert.equal(nearLadder(p), tower)
    assert.equal(guard.lift, 1)
    assert.equal(knifeContact(p, [guard]), null)

    // The foundation must not screen its own elevated lookout from the far side.
    const shooter = { ...p, x: guard.x, y: tower.y - 65, angle: Math.PI / 2 }
    assert.ok(clearPath(shooter, guard))
    assert.equal(gunAim(shooter, [guard]).target, guard)

    act(state, { cover: true })
    assert.ok(p.lift > 0 && p.lift < 1)
    while (p.climbing) act(state, { fire: true, jump: true, mx: 1 })
    assert.equal(state.shots, 0)
    assert.deepEqual([p.tower, p.lift, p.jump], [index, 1, null])
    const cam = beltCamera({ x: 0, y: 0, w: 1152, h: 672 }, p.x)
    const aim = worldAim(cam, (p.x-cam.left)*cam.scale, (feetY(cam,p)-chestHeight*actorScale(p.y))*cam.scale, p.lift)
    assert.ok(distance(aim,p) < 1e-8)
    p.angle = 0
    assert.equal(knifeContact(p, [guard]).guard, guard)
    for (let i = 0; i < 30; i++) act(state, { mx: 1 })
    assert.ok(p.x > foot.x && p.x < tower.x + tower.w)
    act(state, { cover: true })
    while (p.climbing) act(state)
    assert.deepEqual([p.tower, p.lift], [null, 0])
    assert.ok(distance(p, foot) < .001 && freeAt(p.x, p.y))
  }
})

test('a guest predicts the ladder input and reconciles to the same deck as the room', t => {
  const room = new Room('ABCDEF')
  t.after(() => room.close())
  for (const { fighter } of roster.slice(0, 2)) room.join({ addEventListener() {}, send() {}, close() {} }, fighter)
  const [host, member] = [...room.members.values()]
  room.receive(host, JSON.stringify({ type: 'start' }))
  clearInterval(room.timer)
  const state = room.state, p = state.players[1], sent = []
  Object.assign(p, ladderFoot(WATCHTOWERS[0]))
  const guest = new GuestSession(p.id, room.round, packet => {
    room.receive(member, JSON.stringify(packet))
    sent.push(packet)
  })
  guest.receive(structuredClone(state), undefined, 0)
  for (let i = 1; i <= 36; i++) {
    const action = input({ cover: i === 1 })
    const frame = guest.frame(action, STEP, i * STEP * 1000)
    room.tick()
    assert.ok(Math.abs(frame.players[1].lift - p.lift) < 1e-8)
    if (i % 2 === 0) guest.receive(structuredClone(state), member.ack, i * STEP * 1000)
  }
  assert.equal(sent.filter(packet => packet.cover).length, 1)
  assert.deepEqual([guest.displayed.tower, guest.displayed.lift, guest.displayed.climbing], [0, 1, 0])
})
