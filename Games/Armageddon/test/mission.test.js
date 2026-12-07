// Core
import assert from 'node:assert/strict'
import test from 'node:test'
// Components
import { soldierRig } from '../src/fighterAnimation.js'
// Domain
import { padFamily, stick } from '../src/Controls.js'
import { actorScale, beltCamera, chestHeight, floorY, viewports, worldAim } from '../src/beltCamera.js'
import { animationPose, reloadPose, stepMotion, stridePose, STRIDE_FRAMES, torsoView } from '../src/fighterPose.js'
import { firstHit, freeAt } from '../src/geometry.js'
import { createMission, gunAim, neutralInput, stepMission } from '../src/mission.js'
// Consts
import { BRIEFING_DURATION, COVERS, DROP_DURATION, FIGHTER_IDS, LANDING_DURATION, MAGAZINE, RELAY, STEP, WEAPONS, distance, dropTime, dropX, flightX, landingClock } from '../src/island.js'

const mission = (fighters = ['amber']) => createMission(fighters.map((fighter, i) => ({ id: 'p' + i, fighter })))
const act = (s, input = {}) => stepMission(s, { p0: { ...neutralInput(), ...input } })

test('cover anchors to the near face, absorbs incoming shots, and vaults onto clear ground', () => {
  const s = mission(), p = s.players[0], box = COVERS[0]
  act(s, { cover: true })
  assert.equal(p.cover.index, 0)
  for (let i = 0; i < 50; i++) act(s, { mx: 1, my: -1 })
  assert.ok(p.x < box.x && p.y >= box.y)
  assert.equal(firstHit({ x: 540, y: p.y + 1 }, Math.PI, 500, [p]).surface, 'metal')
  act(s, { jump: true })
  assert.ok(p.jump)
  assert.equal(p.cover, null)
  for (let i = 0; i < 15; i++) act(s)
  assert.ok(p.x > box.x + box.w && freeAt(p.x, p.y))
  assert.equal(p.jump, null)
  const high = COVERS[3]
  Object.assign(p, { x: high.x - 15, y: high.y + 40, jumpTime: 0 })
  act(s, { cover: true }); act(s, { jump: true })
  for (let i = 0; i < 15; i++) act(s)
  assert.ok(p.x < high.x)
})

test('shots resolve once at the first obstruction and reloading refills the magazine', () => {
  const s = mission(), p = s.players[0], box = COVERS[0]
  Object.assign(p, { x: box.x - 26, y: box.y + box.h / 2 })
  Object.assign(s.enemies[0], { x: box.x + box.w + 70, y: p.y })
  act(s, { fire: true }); assert.equal(s.enemies[0].hp, 61)
  assert.equal(s.events.at(-1).kind, 'metal')
  for (let i = 0; i < 8; i++) act(s)
  act(s, { cover: true, fire: true, angle: Math.atan2(s.enemies[0].y - p.y, s.enemies[0].x - COVERS[0].x + 14) })
  assert.equal(s.enemies[0].hp, 38)
  assert.equal(p.ammo, MAGAZINE - 2)
  act(s, { reload: true })
  for (let i = 0; i < 36; i++) act(s)
  assert.equal(p.ammo, MAGAZINE)
})

test('a mouse shot at open ground leaves its impact at the chosen point', () => {
  const s = mission(), p = s.players[0]
  act(s, { fire: true, angle: -Math.PI / 2, reach: 43 })
  const impact = s.events.at(-1)
  assert.equal(impact.kind, 'sand')
  assert.ok(Math.abs(impact.x - p.x) < .001 && Math.abs(impact.y - (p.y - 43)) < .001)
})

test('the four skills have different outcomes and respect their cooldowns', () => {
  const s = mission(FIGHTER_IDS)
  const [amber, reef, spark, pulse] = s.players
  s.enemies[0].x = spark.x + 120; s.enemies[0].y = spark.y
  amber.hp = 0
  stepMission(s, { p3: { ...neutralInput(), skill: true } })
  assert.equal(amber.hp, 48)
  stepMission(s, Object.fromEntries([amber, reef, spark].map(p => [p.id, { ...neutralInput(), skill: true }])))
  assert.ok(amber.boost > 0 && s.players.every(p => p.shield > 0))
  assert.ok(s.enemies[0].stun > 0)
  amber.hp = 10
  stepMission(s, { p3: { ...neutralInput(), skill: true } })
  assert.equal(amber.hp, 10)
  assert.ok(pulse.skillTime > 0)
})

test('a teammate can revive a downed fighter and a wiped squad loses', () => {
  const s = mission(['amber', 'reef']), [p, ally] = s.players
  p.hp = 0; ally.x = p.x + 20; ally.y = p.y
  for (let i = 0; i < 62; i++) act(s)
  assert.ok(p.hp > 0)
  p.hp = 0; ally.hp = 0; act(s)
  assert.equal(s.phase, 'lost')
})

test('each fighter can clear the beach, station and final post and destroy the radio tower using player inputs', () => {
  const route = [[254, 720], [RELAY.x - 100, 720], [RELAY.x - 100, RELAY.y], [RELAY.x, RELAY.y]]
  for (const fighter of FIGHTER_IDS) {
    const s = mission([fighter]), p = s.players[0]
    act(s, { cover: true })
    let waypoint = 0
    const phases = new Set([s.phase])
    for (let i = 0; i < 3000 && s.phase !== 'won' && s.phase !== 'lost'; i++) {
      const input = neutralInput()
      const target = s.enemies.find(e => {
        const angle = Math.atan2(e.y - p.y, e.x - p.x)
        return firstHit(p, angle, 610, s.enemies, p.cover?.index).target === e
      })
      if (target) {
        input.angle = Math.atan2(target.y - p.y, target.x - p.x); input.fire = true
      }
      if (!target && waypoint < route.length) {
        if (p.cover) input.cover = true
        else {
          const [x, y] = route[waypoint], d = Math.hypot(x - p.x, y - p.y)
          if (d < 8) waypoint++
          else { input.mx = (x - p.x) / d; input.my = (y - p.y) / d }
        }
      }
      act(s, input)
      phases.add(s.phase)
    }
    assert.equal(s.phase, 'won', fighter + ' at ' + Math.round(p.x) + ',' + Math.round(p.y) + ' waypoint ' + waypoint)
    assert.deepEqual([...phases], ['beach', 'station', 'outpost', 'relay', 'won'])
    assert.equal(s.kills, 6)
    assert.ok(distance(p, RELAY) <= RELAY.radius)
  }
})

test('both laser sights and their shots stop at the same cover, guard or selected distance', () => {
  for (const weapon of ['rifle', 'pistol']) {
    const s = mission(), p = s.players[0], guard = s.enemies[0]
    const coverBox = COVERS.find(box => box.low)
    Object.assign(p, { x: coverBox.x - 26, y: coverBox.y + coverBox.h / 2 })
    Object.assign(guard, { x: coverBox.x + coverBox.w + 70, y: p.y })
    for (const [cover, reach, kind] of [[false, 400, 'metal'], [true, 400, 'hit'], [false, 40, 'sand']]) {
      act(s, { equip: weapon, cover, reach })
      const sight = gunAim(p, s.enemies)
      assert.equal(sight.surface, kind)
      act(s, { fire: true, reach })
      const hit = s.events.at(-1)
      assert.deepEqual([hit.kind, hit.weapon, hit.x, hit.y, hit.coverIndex], [kind, weapon, sight.x, sight.y, sight.coverIndex])
      while (p.fireTime > 0) act(s, { reach })
    }
  }
})

test('a sentry follows early movement and leaves a final dodge window', () => {
  const s = mission(), p = s.players[0], guard = s.enemies[0]
  Object.assign(p, { x: 440, y: 650 })
  Object.assign(guard, { x: 610, y: 650, fireTime: 0, idle: null })
  act(s)
  const initialAngle = guard.angle
  while (guard.charge > .22) act(s, { my: 1 })
  const lockedAngle = guard.angle
  assert.notEqual(lockedAngle, initialAngle)
  while (guard.charge > 0) {
    act(s, { my: 1 })
    assert.equal(guard.angle, lockedAngle)
  }
  assert.equal(s.events.at(-1).weapon, 'guardRifle')
  assert.equal(p.hp, 100)
})

test('gamepad axes ignore drift and the animation selects successive gait and action poses', () => {
  assert.deepEqual(stick(.09, -.07), { x: 0, y: 0 })
  assert.equal(Math.hypot(...Object.values(stick(1, 1))).toFixed(3), '1.000')
  assert.equal(padFamily({ id: 'Wireless Controller (054c)' }), 'PlayStation')
  assert.equal(padFamily({ id: 'Xbox Wireless Controller (045e)' }), 'Xbox')
  const p = mission().players[0]
  p.moving = true
  const frames = Array.from({length:STRIDE_FRAMES},(_,i) => animationPose(p,i,0).frame)
  assert.equal(new Set(frames.map(f => JSON.stringify(stridePose(f)))).size,64)
  assert.deepEqual(animationPose(p,STRIDE_FRAMES,0),{clip:'stride',frame:0})
  p.reloadTime = .6; assert.ok(reloadPose(p) > .9)
  assert.equal(animationPose(p,4,0).clip,'stride')
  assert.equal(animationPose(p,0,1).clip,'cover')
  p.jump = { progress: .5 }; assert.deepEqual(animationPose(p,0,0),{clip:'vault',frame:12})
  p.hp = 0; assert.equal(animationPose(p,0,0).clip,'down')
})

test('all eight running views reject rear aim and fire along the body and barrel on a forward diagonal', () => {
  const views = []
  for (let i = 0; i < 8; i++) {
    const bearing = i*Math.PI/4, s = mission(), p = s.players[0]
    Object.assign(p, { x: 250, y: 650 })
    const move = { mx: Math.cos(bearing), my: Math.sin(bearing) }
    const motion = stepMotion(null,p,0)
    for (const offset of [Math.PI, 3*Math.PI/4, -3*Math.PI/4, Math.PI/2, -Math.PI/2]) {
      act(s, { ...move, angle: bearing + offset, fire: true })
      stepMotion(motion, p, STEP)
    }
    assert.equal(s.shots, 0)
    assert.equal(p.ammo, MAGAZINE)
    assert.ok(Math.cos(p.angle-bearing) > .99999)
    views.push(torsoView(p.angle))
    const frame = motion.gait
    assert.ok(frame > 0)
    stepMotion(motion,p,STEP)
    assert.equal(motion.gait,frame)

    const angle = bearing + Math.PI/4
    act(s, { ...move, angle, reach: 30, fire: true })
    stepMotion(motion, p, STEP)
    const rig = soldierRig(p, motion.gait, 0, s.time, motion.travel)
    const body = rig.body(0,1,0), grip = rig.gear(0,0,0)
    const barrel = Math.atan2(rig.muzzle.depth-grip.depth, rig.muzzle.x-grip.x)
    const hit = s.events.find(e => e.owner === p.id)
    assert.equal(s.shots, 1)
    assert.ok(Math.abs(body.x-Math.cos(angle)) < 1e-8 && Math.abs(body.depth-Math.sin(angle)) < 1e-8)
    assert.ok(Math.cos(barrel-angle) > .99999)
    assert.ok(Math.hypot(hit.x-p.x-30*body.x, hit.y-p.y-30*body.depth) < 1e-8)
  }
  assert.equal(new Set(views.map(view => JSON.stringify(view))).size,8)
  assert.deepEqual(views[2],{ column:0, mirror:1 })
  assert.deepEqual(views[6],{ column:4, mirror:1 })
})

test('a rear target can be hit only after the stationary fighter has turned all the way around', () => {
  for (const [weapon, stance] of [['rifle', {}], ['pistol', { crawl: true }], ['rifle', { cover: true }]]) {
    const s = mission(), p = s.players[0]
    act(s, { equip: weapon, ...stance })
    const ammo = p.ammo
    const attack = { angle: Math.PI, reach: 30, fire: true }
    act(s, attack)
    assert.ok(p.angle > 0 && p.angle < Math.PI)
    while (p.angle < Math.PI && s.tick < 20) {
      assert.equal(s.shots, 0)
      assert.equal(p.ammo, ammo)
      assert.equal(p.flash, 0)
      act(s, attack)
    }
    assert.equal(s.shots, 1)
    assert.equal(p.ammo, ammo - 1)
    const hit = s.events.find(e => e.owner === p.id)
    assert.equal(hit.facing, Math.PI)
    assert.ok(hit.x < p.x && Math.abs(hit.y - p.y) < 1e-8)
  }
})

test('weapons keep separate magazines and can switch during movement and reloading', () => {
  const s = mission(), p = s.players[0]
  act(s,{ fire:true })
  act(s,{ reload:true })
  const y = p.y
  act(s,{ swap:true, my:-1 })
  assert.ok(p.y < y)
  assert.deepEqual([p.weapon,p.ammo,p.reloadTime],['pistol',WEAPONS.pistol.capacity,0])
  for(let i=0;i<8;i++) act(s)
  act(s,{fire:true}); assert.ok(s.events.at(-1).quiet)
  act(s,{swap:true}); assert.deepEqual([p.weapon,p.ammo],['rifle',MAGAZINE-1])
  act(s,{swap:true}); assert.equal(p.ammo,WEAPONS.pistol.capacity-1)
  act(s,{reload:true})
  for(let i=0;i<30;i++)act(s)
  assert.equal(p.ammo,WEAPONS.pistol.capacity)
})

test('each fighter leaves the moving doorway at its speed and splashes down separately on screen', () => {
  const frame = 1 / 60
  let lastRelease = 0, lastSplash = 0
  for (let seat = 0; seat < FIGHTER_IDS.length; seat++) {
    const release = dropTime(seat), doorway = flightX(release), splash = dropX(seat, 1)
    assert.ok(release > lastRelease && doorway > 0)
    assert.equal(dropX(seat, 0), doorway)
    const aircraftStep = flightX(release + frame) - doorway
    const fighterStep = dropX(seat, frame / DROP_DURATION) - doorway
    assert.ok(aircraftStep > 0 && Math.abs(fighterStep - aircraftStep) < aircraftStep * .05)
    assert.ok(splash > Math.max(doorway, lastSplash) && splash < 1)
    assert.ok(splash < flightX(release + DROP_DURATION))
    lastRelease = release
    lastSplash = splash
  }
})

test('landing holds the squad and guards until shore, and sentries keep their posts', () => {
  const s = createMission([{id:'p0',fighter:'amber'}],true), start = structuredClone(s)
  while(s.time < LANDING_DURATION-STEP) act(s,{mx:1,fire:true,swap:true})
  assert.equal(s.phase,'landing')
  assert.deepEqual(s.players,start.players)
  assert.deepEqual(s.enemies,start.enemies)
  while(s.phase==='landing') act(s)
  for(let i=0;i<100;i++)act(s)
  assert.deepEqual(s.enemies.map(e=>[e.x,e.y]),start.enemies.map(e=>[e.x,e.y]))
  assert.ok(s.shots===0 && s.startedAt >= LANDING_DURATION)
})

test('the menu flight reaches the first jump at forty seconds and holds combat through the swim', () => {
  const state = createMission([{ id: 'p0', fighter: 'amber' }], true, true)
  const guards = structuredClone(state.enemies)
  assert.ok(Math.abs(landingClock({ ...state, time: 40 }) - dropTime(0)) < 1e-9)
  while (state.time < BRIEFING_DURATION + LANDING_DURATION - STEP) act(state, { fire: true })
  assert.equal(state.phase, 'landing')
  assert.equal(state.shots, 0)
  assert.deepEqual(state.enemies, guards)
  while (state.phase === 'landing') act(state)
  assert.equal(state.phase, 'beach')
})

test('each split camera follows its own fighter and maps a torso back to its ground coordinates', () => {
  for(const [w,h] of [[1200,680],[390,844]]) for(const count of [2,3,4]){
    const panes = viewports(count,w,h)
    assert.equal(panes.reduce((sum,r)=>sum+r.w*r.h,0),w*h)
    const cams = panes.map((r,i)=>beltCamera(r,i===0?250:1450))
    assert.ok(cams[0].left+150 < cams[1].left)
    for (const [i,cam] of cams.entries()) {
      const x = i===0?250:1450, y=525
      const result = worldAim(cam,cam.rect.x+(x-cam.left)*cam.scale,
        cam.rect.y+(floorY(cam,y)-actorScale(y)*chestHeight)*cam.scale)
      assert.ok(Math.hypot(result.x-x,result.y-y)<.00001)
    }
  }
})

test('direct selection, crawling and gear retain both magazines and the previous gun', () => {
  const s = mission(), p = s.players[0]
  act(s,{ fire:true })
  const x = p.x
  act(s,{ equip:'knife', crawl:true, mx:1 })
  assert.equal(p.weapon,'knife')
  assert.equal(animationPose(p,5,0).clip,'crawl')
  assert.ok(p.x>x && p.x-x < 3)
  act(s,{ equip:'pulse' }); act(s,{ swap:true })
  assert.deepEqual([p.weapon,p.ammo],['pistol',9])
  act(s,{ equip:'rifle', crawl:true })
  assert.deepEqual([p.prone,p.weapon,p.ammo],[false,'rifle',17])
})

test('a rear grab pairs both actors until one completion and releases an abandoned target', () => {
  const s = mission(['amber','reef']), [p,ally] = s.players, guard = s.enemies[0]
  guard.angle = Math.PI
  Object.assign(p,{ x:guard.x+40, y:guard.y })
  Object.assign(ally,{ x:guard.x+36, y:guard.y, weapon:'knife' })
  for (let i=0;i<5;i++) act(s,{ equip:'knife', crawl:i===0, mx:-1, angle:Math.PI })
  const attack = { ...neutralInput(),fire:true,angle:Math.PI }
  stepMission(s,{p0:attack,p1:attack})
  assert.equal(p.grab?.target,guard.id)
  assert.equal(guard.heldBy,p.id)
  assert.equal(ally.grab,null)
  assert.ok(guard.hp>0)
  for (let i=0;i<12;i++) act(s,{mx:-1})
  assert.ok(p.grab.left>0 && guard.hp>0 && !guard.charge)
  for (let i=0;i<15;i++) act(s,{angle:attack.angle})
  assert.equal(p.grab,null)
  assert.equal(s.kills,1)
  assert.ok(!s.enemies.includes(guard))
  const other=s.enemies[0]
  Object.assign(p,{x:other.x+23,y:other.y,fireTime:0})
  other.angle=Math.PI
  stepMission(s,{p0:attack})
  assert.equal(other.heldBy,p.id)
  s.players=s.players.filter(member=>member!==p)
  stepMission(s,{})
  assert.equal(other.heldBy,null)
})

test('a wall blocks a knife action and a station screens a crawling fighter from guard sight and fire', () => {
  const s=mission(), p=s.players[0], guard=s.enemies[0]
  const wall=COVERS.find(box=>box.kind==='wall'), hut=COVERS.find(box=>box.kind==='station')
  Object.assign(p,{x:wall.x-13.5,y:wall.y+16,weapon:'knife'})
  Object.assign(guard,{x:wall.x+16,y:wall.y-13.5,angle:0})
  assert.ok(freeAt(p.x,p.y) && freeAt(guard.x,guard.y) && distance(p,guard)<44)
  act(s,{fire:true,angle:-Math.PI/4})
  assert.equal(guard.hp,guard.maxHp)
  assert.equal(p.grab,null)
  Object.assign(p,{x:hut.x+hut.w/2,y:hut.y-14})
  Object.assign(guard,{x:p.x,y:hut.y+hut.h+22,angle:-Math.PI/2,fireTime:0,charge:0})
  act(s,{crawl:true})
  for (let i=0;i<70;i++) act(s)
  assert.equal(p.hp,100)
  assert.equal(guard.charge,0)
  assert.equal(firstHit(guard,-Math.PI/2,200,[p]).surface,'metal')
  act(s,{equip:'rifle',cover:true,angle:Math.PI/2,fire:true})
  assert.equal(COVERS[p.cover.index],hut)
  assert.equal(s.events.at(-1).kind,'metal')
  assert.equal(guard.hp,guard.maxHp)
})

test('the thrown equipment arcs before stunning nearby guards and can be used again after its cooldown', () => {
  const s=mission(), p=s.players[0], [near,far]=s.enemies
  p.x=420; p.y=320
  Object.assign(near,{x:490,y:320}); Object.assign(far,{x:790,y:550})
  act(s,{equip:'pulse',fire:true,reach:68})
  assert.equal(s.pulses.length,1)
  assert.equal(s.pulses[0].fromX,p.x)
  assert.equal(near.stun,0)
  for(let i=0;i<19;i++) act(s,{fire:true,reach:68})
  assert.equal(s.pulses.length,0)
  assert.ok(near.stun>2 && far.stun===0)
  assert.equal(s.events.filter(e=>e.kind==='pulse').length,1)
  for(let i=0;i<151;i++) act(s)
  act(s,{fire:true,reach:85})
  assert.ok(s.pulses.length===1 && p.gearTime>4 && p.ammo===18)
})

test('a solo fighter can reach a rear grab from the beach spawn using crawl and attack controls', () => {
  const s = mission(), p = s.players[0], guard = s.enemies[0]
  act(s,{equip:'knife',crawl:true})
  for (const [x,y] of [[940, 402], [guard.x - 28, guard.y]]) {
    for (let tick=0;tick<600;tick++) {
      const dx=x-p.x, dy=y-p.y, d=Math.hypot(dx,dy)
      if (d<4) break
      act(s,{mx:dx/d,my:dy/d,angle:Math.atan2(dy,dx)})
    }
    assert.ok(Math.hypot(x-p.x,y-p.y)<4 && p.hp>0)
  }
  act(s,{fire:true,angle:Math.atan2(guard.y-p.y,guard.x-p.x)})
  assert.equal(p.grab?.target,guard.id)
  for(let i=0;i<24;i++) act(s)
  assert.equal(s.kills,1)
  assert.equal(s.shots,0)
})
