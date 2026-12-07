// Core
import test from 'node:test'
import assert from 'node:assert/strict'
// Domain
import Shift, { SHIFT_SECONDS } from '../src/Shift.js'
import { bodyTarget, cases, careSite, isChild, pediatricCases, wardsByCase } from '../src/catalog.js'
import { liftPosition, transportPhase } from '../src/transport.js'

function advance(shift, seconds) {
  for (let left = seconds; left > 0; left -= .125) shift.tick(Math.min(.125,left))
}
function until(shift, predicate) {
  while (!predicate() && !shift.ended) shift.tick(.125)
  assert.ok(predicate(), 'Expected state before the end of the shift')
}

test('every admission starts at reception, rides to its unit and only then starts a care deadline', () => {
  const s = new Shift(() => .34)
  assert.equal(s.waiting().length, 0)
  assert.equal(s.transport.patient.due, null)
  for (let id=0; id<4; id++) {
    const run = s.transport
    assert.equal(run.kind, 'admission')
    assert.equal(run.origin, 0)
    assert.equal(run.phases[0].name, 'ambulance-in')
    const p = run.patient
    if (p.floor > 0) {
      assert.deepEqual(run.phases.map(phase=>phase.name).slice(3,6), ['board','ride','unboard'])
      assert.equal(run.destination,p.floor)
    }
    assert.equal(s.treat(p.id,'patch','knee'),'unavailable')
    until(s, () => Boolean(s.beds[p.slot]))
    assert.equal(s.beds[p.slot], p)
    assert.equal(p.due, s.elapsed+p.patience)
    assert.ok(isChild(p.actor) ? p.floor===4 && p.room===0 : wardsByCase[cases[p.condition].id].includes(p.floor))
    if (id===3) assert.equal(cases[p.condition].id, 'leg')
  }
})

test('treatment is local, atomic and idempotent on a deadline', () => {
  const s=new Shift(() => .34)
  until(s,()=>s.beds[0])
  const p=s.beds[0]
  assert.equal(s.treat(p.id,'patch','knee'),'unavailable')
  s.room=0
  assert.equal(s.treat(p.id,'food','knee'),'retry')
  assert.equal(s.treat(p.id,'patch','mouth'),'retry')
  p.due=s.elapsed+.25
  assert.equal(s.treat(p.id,'patch','knee'),'applied')
  assert.equal(s.treat(p.id,'patch','knee'),'unavailable')
  advance(s,2)
  assert.equal(s.score,10)
  assert.equal(s.helped,1)
  assert.equal(s.transferred,0)
  assert.equal(s.treat(p.id,'patch','knee'),'unavailable')
})

test('the examination unlocks water at the mouth and scores once', () => {
  const s=new Shift(() => .34)
  until(s,()=>s.beds[4])
  const p=s.beds[4]
  s.room=0
  s.floor=p.floor
  assert.equal(s.treat(p.id,'thermometer','forehead'),'applied')
  advance(s,1.75)
  assert.equal(s.score,0)
  assert.equal(s.treat(p.id,'water','forehead'),'retry')
  assert.equal(s.treat(p.id,'water','mouth'),'applied')
  advance(s,2.5)
  assert.equal(s.score,10)
})

test('a crew waits for a doctor already riding, can reserve the lift and leaves stairs usable', () => {
  const s=new Shift(() => .34)
  until(s,()=>s.transport?.patient.id===1)
  advance(s,4.9)
  assert.equal(s.travel(4,'lift'),true)
  advance(s,1)
  assert.equal(s.transport.age,s.transport.liftStart)
  assert.equal(s.transport.cabinFrom,null)
  until(s,()=>!s.journey)
  assert.equal(s.floor,4)
  assert.equal(s.transport.cabinFrom,4)
  assert.equal(s.travel(1,'lift'),false)
  assert.equal(s.travel(2,'stairs'),false)
  assert.equal(s.travel(3,'stairs'),true)
  const run=s.transport
  until(s,()=>transportPhase(run).name==='ride')
  advance(s,.5)
  const floor=liftPosition(s,transportPhase(run)).floor
  assert.ok(floor>0 && floor<1)
  until(s,()=>!s.busy)
  assert.equal(s.liftFloor,1)
  assert.equal(s.floor,3)
})

test('an expired patient cannot be treated while the crew carries them to a waiting ambulance', () => {
  const s=new Shift(() => .34)
  until(s,()=>s.beds[4])
  const p=s.beds[4]
  p.due=s.elapsed+.1
  advance(s,.125)
  assert.equal(s.transferred,1)
  assert.equal(s.beds[4],null)
  s.room=0;s.floor=p.floor
  assert.equal(s.treat(p.id,'thermometer','forehead'),'unavailable')
  until(s,()=>s.transport?.kind==='transfer' && s.transport.patient===p)
  const run=s.transport
  assert.deepEqual(run.phases.map(phase=>phase.name), ['from-bed','origin-hall','board','ride','unboard','destination-hall','ambulance-in','load','depart'])
  until(s,()=>s.transport!==run)
})

test('reservations are unique and cases use an appropriate ward, including children and rehabilitation', () => {
  const s=new Shift(() => .42)
  let admissions=0
  const children=new Set()
  while (!s.ended) {
    advance(s,.25)
    const active=[...s.waiting(), ...s.admissions, ...s.queue]
    if(s.transport)active.push(s.transport.patient)
    assert.equal(new Set(active.map(p=>p.slot)).size,active.length)
    for (const e of s.events.splice(0)) if(e.type==='admitted') {
      admissions++
      const p=e.patient
      if(isChild(p.actor)){assert.equal(p.floor,4);assert.equal(p.room,0);assert.ok(pediatricCases.has(cases[p.condition].id));children.add(p.actor)}
      else {assert.ok(wardsByCase[cases[p.condition].id].includes(p.floor));if(p.floor===4)assert.equal(p.room,1)}
    }
  }
  assert.ok(admissions>=7)
  assert.ok(children.size>=1)
  assert.equal(s.elapsed,SHIFT_SECONDS)
  assert.equal(s.minutes,1080)
  assert.equal(s.travel(1,'stairs'),false)
})

test('a fractured leg goes to surgery even when the next pediatric bed is available', () => {
  const shift = new Shift(() => .5)
  shift.serial = 6
  const fracture = cases.findIndex(entry => entry.id === 'leg')
  shift.caseDeck = [fracture]
  shift.spawn()
  const patient = shift.admissions.at(-1)
  assert.equal(patient.condition,fracture)
  assert.equal(patient.floor,3)
})

test('every action has a body target and adhesive plasters support three distinct sites', () => {
  const sites=[]
  for(const [condition,c] of cases.entries())for(const [step,tool] of c.steps.entries()){
    const site=careSite({condition,step})
    for (const actor of [3,8,9]) {
      const target=bodyTarget(actor,site)
      assert.ok(target.label && target.x>0 && target.x<100 && target.y>0 && target.y<100,c.id+' '+tool)
    }
    if(tool==='patch')sites.push(site)
  }
  assert.deepEqual(sites.sort(),['elbow','hand','knee'])
  assert.ok(bodyTarget(8,'mouth').y > bodyTarget(3,'mouth').y)
})
