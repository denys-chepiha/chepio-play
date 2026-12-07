// Core
import test from 'node:test'
import assert from 'node:assert/strict'
// Domain
import Shift, { SHIFT_SECONDS } from '../src/Shift.js'
import { cases } from '../src/catalog.js'

function advance(shift, seconds) {
  for (let left = seconds; left > 0; left -= .25) shift.tick(Math.min(.25,left))
}

test('a visit is local, idempotent and can finish a treatment started at its deadline', () => {
  const s = new Shift(() => .34), p = s.beds[0]
  assert.equal(s.treat(p.id,'patch'),'unavailable')
  s.room=0
  assert.equal(s.treat(p.id,'food'),'retry')
  p.due=.25
  assert.equal(s.treat(p.id,'patch'),'applied')
  assert.equal(s.treat(p.id,'patch'),'unavailable')
  advance(s,1.5)
  assert.equal(s.helped,1)
  assert.equal(s.score,10)
  assert.equal(s.transferred,0)
  assert.equal(s.treat(p.id,'patch'),'unavailable')
})

test('an examination reveals the second tool and scores once', () => {
  const s=new Shift(), p=s.beds[1]
  s.room=0
  assert.deepEqual(cases[p.condition].steps,['thermometer','water'])
  assert.equal(s.treat(p.id,'water'),'retry')
  assert.equal(s.treat(p.id,'thermometer'),'applied')
  advance(s,1.25)
  assert.equal(s.score,0)
  assert.equal(s.treat(p.id,'water'),'applied')
  advance(s,1.25)
  assert.equal(s.score,10)
})

test('a departure reserves the lift, allows adjacent stairs, then reaches the ambulance', () => {
  const s=new Shift(), p=s.beds[4]
  p.due=.25
  advance(s,.25)
  assert.equal(s.transport.patient.id,p.id)
  assert.equal(s.beds[4],null)
  assert.equal(s.transferred,1)
  assert.equal(s.travel(4,'lift'),false)
  assert.equal(s.travel(2,'stairs'),false)
  assert.equal(s.travel(1,'stairs'),true)
  advance(s,3.5)
  assert.equal(s.floor,1)
  assert.equal(s.busy,true)
  advance(s,5)
  assert.equal(s.busy,false)
  assert.equal(s.transport.kind,'transfer')
  assert.equal(s.travel(4,'lift'),true)
  advance(s,5)
  assert.equal(s.floor,4)
  assert.equal(s.transport,null)
})

test('a doctor already in the lift finishes before queued transfers start', () => {
  const s=new Shift()
  assert.equal(s.travel(4,'lift'),true)
  s.beds[0].due=.5
  s.beds[1].due=.5
  advance(s,1)
  assert.equal(s.transport,null)
  assert.equal(s.queue.length,2)
  advance(s,3)
  assert.equal(s.floor,4)
  assert.equal(s.transport.patient.id,0)
  assert.equal(s.queue.length,1)
})

test('surgery temporarily occupies the lift and the clock stops exactly at 18:00', () => {
  const s=new Shift(() => .4)
  assert.equal(s.minutes,480)
  advance(s,49.5)
  assert.equal(s.transport.kind,'surgery')
  assert.equal(s.travel(2,'lift'),false)
  advance(s,9)
  assert.equal(s.busy,false)
  advance(s,SHIFT_SECONDS)
  assert.equal(s.elapsed,SHIFT_SECONDS)
  assert.equal(s.minutes,1080)
  const departures=s.transferred
  advance(s,10)
  assert.equal(s.transferred,departures)
  assert.equal(s.travel(1,'stairs'),false)
  assert.equal(s.score,0)
})
