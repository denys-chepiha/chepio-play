// Core
import assert from 'node:assert/strict'
import test from 'node:test'
// Domain
import { guardFallRig } from '../src/fighterAnimation.js'
import { createMission, neutralInput, stepMission } from '../src/mission.js'
// Services
import Room from '../network/Room.js'
import GuestSession from '../src/GuestSession.js'
// Consts
import { COVERS, GUARD_FALL_LIFETIME, STEP, WEAPONS } from '../src/island.js'

const input = changes => ({ ...neutralInput(), ...changes })
const deaths = state => state.events.filter(event => event.kind === 'down')

function encounter() {
  const state = createMission([{ id: 'solo', fighter: 'amber' }])
  Object.assign(state.players[0], { x: 395, y: 290 })
  state.enemies.slice(0, 2).forEach((guard, index) => Object.assign(guard, { x: 495 + 120*index, y: 290, angle: Math.PI }))
  return state
}

test('only the finishing hit selects a fall, and only the struck guard can take a head hit', t => {
  const state = encounter(), [front, rear] = state.enemies, player = state.players[0]
  t.mock.method(Math, 'random', () => .1)
  function shoot(headTarget) {
    player.fireTime = 0
    stepMission(state, { solo: input({ fire: true, headTarget }) })
    return state.events.at(-1)
  }
  assert.equal(shoot(front.id).head, true)
  assert.equal(front.hp, front.maxHp - WEAPONS.rifle.damage)
  assert.equal(deaths(state).length, 0)
  shoot(null)
  assert.equal(shoot(rear.id).head, undefined)
  assert.equal(deaths(state)[0].fall, 'forward')
  assert.equal(rear.hp, rear.maxHp)
  rear.hp = 1
  assert.equal(shoot(rear.id).head, true)
  assert.deepEqual(deaths(state).map(e => e.fall), ['forward', 'back'])
  assert.equal(state.kills, 2)
  assert.equal(state.phase, 'station')
  const atDeath = structuredClone(deaths(state))
  for (let tick = 0; tick < 1 / STEP; tick++) stepMission(state, {})
  assert.deepEqual(deaths(state), atDeath)
  for (let tick = 0; tick <= (GUARD_FALL_LIFETIME - 1) / STEP; tick++) stepMission(state, {})
  assert.equal(deaths(state).length, 0)
  assert.equal(state.kills, 2)
})

test('a frontal knife finish can roll a guard onto their side, and cover stops a head shot', t => {
  const state = encounter(), guard = state.enemies[0], player = state.players[0]
  t.mock.method(Math, 'random', () => .9)
  const wall = COVERS.find(box => box.kind === 'wall')
  Object.assign(player, { x: wall.x - 35, y: wall.y + wall.h/2 })
  Object.assign(guard, { x: wall.x + wall.w + 25, y: player.y, hp: 1 })
  stepMission(state, { solo: input({ fire: true, headTarget: guard.id }) })
  assert.equal(state.events.at(-1).kind, 'metal')
  assert.equal(guard.hp, 1)
  Object.assign(guard, { x: 495, y: 290, angle: Math.PI })
  Object.assign(player, { x: guard.x - 26, y: guard.y, fireTime: 0 })
  stepMission(state, { solo: input({ equip: 'knife', fire: true }) })
  assert.equal(deaths(state)[0].fall, 'side')
  assert.equal(state.kills, 1)
})

test('a short guest head shot keeps its aim through both tick buffers and broadcasts one fall', t => {
  const room = new Room('ABCDEF'), snapshots = [[], []]
  t.after(() => room.close())
  for (const inbox of snapshots) room.join({ addEventListener() {}, close() {}, send(raw) {
    const packet = JSON.parse(raw)
    if (packet.type === 'state') inbox.push(packet.state)
  } })
  const [host, member] = [...room.members.values()]
  room.receive(host, JSON.stringify({ type: 'start' }))
  const state = room.state, guard = state.enemies[0]
  Object.assign(guard, { x: 495, y: 290, hp: 1, idle: 'seated' })
  Object.assign(state.players[1], { x: guard.x - 80, y: guard.y })
  const guest = new GuestSession(member.id, room.round, packet => room.receive(member, JSON.stringify(packet)))
  guest.receive(structuredClone(state), undefined, 0)
  guest.frame(input({ fire: true, headTarget: guard.id }), STEP/2, 16)
  guest.frame(input(), STEP/2, 34)
  guest.frame(input(), STEP, 67)
  assert.equal(member.input.fire, false)
  room.tick()
  room.tick()
  const first = deaths(snapshots[0].at(-1))
  assert.equal(first.length, 1)
  assert.equal(first[0].fall, 'back')
  assert.equal(first[0].idle, 'seated')
  assert.deepEqual(deaths(snapshots[1].at(-1)), first)
})

test('each fall starts upright and settles into its own grounded silhouette at every facing', () => {
  for (let i = 0; i < 8; i++) {
    const angle = i*Math.PI/4, guard = { angle, hp: 1 }
    for (const fall of ['forward', 'side', 'back']) {
      function crown(age) {
        const { pose, body } = guardFallRig(guard, fall, age)
        const point = body(0, pose.waist + pose.lean + pose.headLean, pose.hip + pose.chest + pose.head)
        return { height: point.depth*.38 - point.y, forward: point.x*Math.cos(angle) + point.depth*Math.sin(angle),
          side: point.depth*Math.cos(angle) - point.x*Math.sin(angle) }
      }
      const start = crown(0), mid = crown(.36), rest = crown(1)
      assert.ok(start.height > 80 && mid.height < start.height - 8 && mid.height > rest.height + 8)
      assert.ok(rest.height >= 0 && rest.height < 12)
      assert.ok(fall === 'side' ? rest.side > 65 : fall === 'back' ? rest.forward < -65 : rest.forward > 65)
      assert.deepEqual(crown(2), rest)
    }
  }
})
