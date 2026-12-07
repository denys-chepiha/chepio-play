// Domain
import { fieldPose, flightPose, reloadPose, torsoView } from './fighterPose.js'
// Consts
import { FIGHTER_IDS, GRAB_DURATION, clamp } from './island.js'

const palettes = {
  amber: ['#626f4f', '#9d9f72', '#424e37', '#e4aa59'],
  reef: ['#536865', '#93a395', '#344942', '#80cee0'],
  spark: ['#667351', '#a2a577', '#3b4e38', '#c4a0db'],
  pulse: ['#687a4e', '#a4b278', '#415139', '#b9db86'],
  guard: ['#8c7054', '#b99b71', '#5b4938', '#d28a6d']
}
const outline = '#252e2b'
const origin = { x: 0, y: 0, depth: 0 }
const torsoWidth = 144, torsoHeight = 160, partSize = 80
const parts = { sleeve:0, cuff:1, glove:2, thigh:3, shin:4, pad:5, toe:6, profile:7, heel:8 }

function costume(type, atlas, heading) {
  return { ...torsoView(heading), heading, atlas, tones:palettes[type], row:type === 'guard' ? 4 : FIGHTER_IDS.indexOf(type) }
}

export function polygon(c, color, points) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fill()
}

// Rotate horizontal offsets on the ground plane. Height stays upright at every bearing.
function rigSpace(angle, root = origin) {
  const cos = Math.cos(angle), sin = Math.sin(angle)
  return (side, forward, height) => {
    const depth = side * cos + forward * sin
    return { x: root.x + forward*cos - side*sin, y: root.y + depth*.38 - height, depth: root.depth + depth }
  }
}

function line(c, a, b, width, color) {
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(a.x, a.y); c.lineTo(b.x, b.y)
  c.stroke()
}

function plate(c, point, rx, ry, color) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(point.x, point.y, rx, ry, 0, 0, Math.PI*2)
  c.fill()
}

function clothing(c, kit, part, x, y, w, h) {
  c.drawImage(kit.atlas,part*partSize,5*torsoHeight+kit.row*partSize,partSize,partSize,x,y,w,h)
}

function sleeveOrTrouser(c, kit, part, a, b, width) {
  const dx = b.x-a.x, dy = b.y-a.y
  c.save()
  c.translate(a.x,a.y)
  c.rotate(Math.atan2(-dx,dy))
  clothing(c,kit,part,-width/2,-width*.25,width,Math.hypot(dx,dy)+width*.52)
  c.restore()
}

function leg(c, body, step, pose, side, key, kit) {
  const [foot, sole, knee, bend] = key, spread = pose.spread
  const hip = body(pose.sway + side*5, pose.waist, pose.hip)
  const bootSide = side*7.1*spread + (pose.bootDrift || 0)
  const pad = step(side*7.4*spread, knee, bend), ankle = step(bootSide, foot, sole+5)
  const boot = step(bootSide, foot, sole)
  if (!kit.atlas?.naturalWidth) {
    line(c,hip,pad,9,kit.tones[0]); line(c,pad,ankle,7,kit.tones[2])
    line(c,ankle,rigSpace(kit.heading,boot)(0,4,1.5),6,outline)
    return
  }
  sleeveOrTrouser(c,kit,parts.thigh,hip,pad,11.8)
  sleeveOrTrouser(c,kit,parts.shin,pad,ankle,8.5)
  if (kit.column < 3) clothing(c,kit,parts.pad,pad.x-3.8,pad.y-3.2,7.6,6.1)
  const profile = kit.column > 0 && kit.column < 4
  const width = 8.4 + Math.abs(Math.cos(kit.heading))*5.3
  c.save(); c.translate(boot.x,boot.y)
  if (pose.falling) c.rotate(Math.atan2(ankle.x - boot.x, boot.y - ankle.y))
  c.scale(kit.mirror,1)
  clothing(c,kit,profile ? parts.profile : kit.column === 0 ? parts.toe : parts.heel,
    -width*(profile ? .33 : .5),-8.9,width,10.4)
  c.restore()
}

function drawTorso(c, kit, pose, body) {
  const { column, mirror, row, atlas } = kit
  const waist = body(pose.sway, pose.waist, pose.hip-1)
  const neck = body(-pose.sway*.45, pose.waist+pose.lean, pose.hip+pose.chest)
  const crown = body(-pose.sway*.45, pose.waist+pose.lean+pose.headLean, pose.hip+pose.chest+pose.head)
  if (!atlas?.naturalWidth) {
    const t = kit.tones
    line(c, waist, neck, 23, t[2]); line(c, waist, neck, 18, t[0])
    line(c, neck, crown, 14, t[2])
    if (column < 3) plate(c, {x:crown.x+Math.cos(kit.heading)*3, y:crown.y+6}, 6, 2.3, t[3])
    return
  }
  const w = torsoWidth, h = torsoHeight
  const collar = Math.round(h*.43), width = 46
  // The head stays lifted while the vest leans forward to crawl or back during a fall.
  function strip(from, to, top, bottom, height) {
    let dx = top.x - bottom.x, dy = bottom.y - top.y
    const tilt = Math.atan2(dx, pose.falling ? dy : Math.max(8, Math.abs(dy)))
    // Keep the helmet and vest visible when the guard falls straight toward the camera.
    if (pose.falling && Math.hypot(dx, dy) < height * .32) {
      dx = Math.sin(tilt) * height * .32
      dy = Math.cos(tilt) * height * .32
    }
    c.save()
    c.transform(Math.cos(tilt)*mirror, Math.sin(tilt)*mirror, -dx/height, dy/height, bottom.x, bottom.y)
    c.drawImage(atlas, column*w, row*h+from, w, to-from, -width/2, -height, width, height)
    c.restore()
  }
  strip(collar, h, neck, waist, 30)
  strip(0, collar, crown, neck, 21)
}

function drawArm(c, arm, kit) {
  const { shoulder, elbow, hand } = arm
  if (!kit.atlas?.naturalWidth) {
    line(c,shoulder,elbow,7,kit.tones[0]); line(c,elbow,hand,5.5,kit.tones[2])
    return
  }
  sleeveOrTrouser(c,kit,parts.sleeve,shoulder,elbow,8.6)
  sleeveOrTrouser(c,kit,parts.cuff,elbow,hand,6.3)
  clothing(c,kit,parts.glove,hand.x-3.1,hand.y-2.9,6.2,5.8)
}

function quad(c, color, a, b, d, e) {
  polygon(c, color, [a.x,a.y,b.x,b.y,d.x,d.y,e.x,e.y])
}

function gearBlock(c, at, start, end, bottom, top, half, color, light) {
  const near = at(half,0,0).depth >= at(-half,0,0).depth ? half : -half
  const tip = at(0,end,0).depth >= at(0,start,0).depth ? end : start
  quad(c,color,at(near,start,top),at(near,end,top),at(near,end,bottom),at(near,start,bottom))
  quad(c,'#374644',at(-near,tip,top),at(near,tip,top),at(near,tip,bottom),at(-near,tip,bottom))
  quad(c,light,at(-near,start,top),at(-near,end,top),at(near,end,top),at(near,start,top))
}

function barrelEnd(p) {
  if (p.weapon === 'pistol') return 28
  return p.fighter ? 33 : 36
}

function equipment(c, p, at, type, time) {
  if (p.weapon === 'pulse') {
    gearBlock(c,at,9,15,-4,4,3.8,'#2e4544','#566c5c')
    gearBlock(c,at,8.8,15.2,.3,1.8,4,'#82cfb5','#b4e9d8')
    return
  }
  if (p.weapon === 'knife') {
    gearBlock(c,at,8,15,-1.7,1.4,1.5,'#39483e','#637065')
    const tip = at(0,32,3.2)
    quad(c,'#bbc7be',at(-1.1,15,2),tip,at(1,23,-.8),at(1,15,-1.3))
    line(c,at(-1,15,2),tip,1,'#e1e4d7')
    return
  }
  const pistol = p.weapon === 'pistol', mp5 = !pistol && type !== 'guard'
  const receiver = pistol ? 17 : mp5 ? 21 : 23
  if (!pistol) gearBlock(c,at,mp5 ? -2 : -4,7,-2.5,1.8,1.9,'#303a37','#627068')
  gearBlock(c,at,7,10,-6,.3,1.7,'#25322e','#45534b')
  gearBlock(c,at,6,receiver,-.6,3,2,'#262f31','#83928a')
  if (!pistol) gearBlock(c,at,14,18,-6.5,0,1.7,'#394642','#647064')
  if (mp5) gearBlock(c,at,15,18.5,-8.5,-6,1.65,'#394642','#647064')
  const muzzle = barrelEnd(p)
  gearBlock(c,at,receiver,muzzle,mp5 ? -.4 : .35,mp5 ? 3.2 : 2.4,mp5 ? 2.15 : pistol ? 1.8 : 1.05,'#293632','#53635c')
  if (type === 'guard' && p.muzzle > .04) {
    const flash = at(0,muzzle,1.5), tip = at(0,muzzle+8+Math.sin(time*61)*2,1.5)
    line(c,flash,tip,3.1,'#ffd583')
    plate(c,flash,2.6,2.1,'#fff0b0')
  }
}

function limbsAndBody(c, kit, body, pose, step = body, torsoKit = kit) {
  const legs = pose.legs.map((key, index) => {
    const side = index ? -1 : 1
    return { key, side, depth: step(side*7, (key[0]+key[2])*.5,0).depth }
  }).sort((a,b) => a.depth-b.depth)
  for (const limb of legs) leg(c,body,step,pose,limb.side,limb.key,kit)
  drawTorso(c,torsoKit,pose,body)
}

export function soldierRig(p, gait, cover, time, travel = p.angle) {
  const heading = p.angle
  const pose = fieldPose(p,gait,cover,time), body = rigSpace(heading)
  // Keep the hip anchors facing the sight while footfalls follow travel on the ground.
  const strideSide = Math.sin(travel - heading), strideForward = Math.cos(travel - heading)
  const step = pose.clip === 'stride'
    ? (side, reach, height) => body(side + reach*strideSide, reach*strideForward, height)
    : body
  const chest = body(0,pose.waist+pose.lean,pose.hip+pose.chest-11)
  const aim = rigSpace(heading,chest), reload = reloadPose(p)
  const reach = p.grab ? 11*Math.sin(Math.min(1,(1-p.grab.left/GRAB_DURATION)*4)*Math.PI/2)
    : p.swing > 0 ? 10*Math.sin(Math.PI*(1-p.swing/.47)) : 0
  const size = p.prone || p.hp <= 0 ? .78 : 1
  const kick = Math.min(1,(p.flash || 0)/.16)
  const gear = (side, forward, height) => aim(3+side*size, (forward+reach-2*kick)*size, (height+forward*(.04-reload*.48))*size)
  const head = body(-pose.sway*.45, pose.waist + pose.lean + pose.headLean*.55, pose.hip + pose.chest + pose.head*.55)
  return { pose, body, step, chest, head, gear, heading, gait, muzzle: gear(0,barrelEnd(p),1.4) }
}

const guardFalls = {
  forward: { bearing: .12, duration: .74, crouch: 13, handHeight: 55 },
  side: { bearing: 1.26, duration: .86, crouch: 17, handHeight: 33 },
  back: { bearing: Math.PI - .08, duration: .68, crouch: 6, handHeight: 24 }
}

function betweenPoints(a, b, t) {
  return { x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t, depth: a.depth + (b.depth-a.depth)*t }
}

export function guardFallRig(guard, fall, age, startedAt = 0) {
  const rig = soldierRig(guard, 0, 0, startedAt)
  // A rear grab has already carried the guard to the ground.
  if (!guardFalls[fall]) return rig
  const { bearing, duration, crouch, handHeight } = guardFalls[fall]
  const t = clamp(age / duration, 0, 1)
  const drop = clamp((t - .05) / .77, 0, 1), settle = clamp((t - .82) / .18, 0, 1)
  const tilt = Math.PI / 2 * drop * drop * (3 - 2*drop) - .07 * Math.sin(Math.PI * settle)
  const sin = Math.sin(tilt), cos = Math.cos(tilt)
  const side = Math.sin(bearing), forward = Math.cos(bearing)
  const ground = rig.body, pose = rig.pose
  const bend = Math.sin(Math.PI * t)
  pose.falling = true
  pose.hip -= crouch * bend + 4 * drop
  const [lead, trail] = pose.legs
  pose.legs = [
    [lead[0] + 5*bend, lead[1], lead[2] + crouch*bend, lead[3] - 5*bend],
    [trail[0]*(1-drop), trail[1] + 3*bend, trail[2] + 9*drop, trail[3] - 8*bend]
  ]
  pose.spread += (fall === 'side' ? -.35 : .32) * drop

  // Rotate each joint from upright into the fall plane, with the ground supporting the lower side.
  const body = (s, f, height) => {
    const along = side*s + forward*f
    const shift = along*(cos-1) + height*sin
    return ground(s + side*shift, f + forward*shift, Math.max(0, height*cos - along*sin + 6*sin))
  }
  const heading = rig.heading
  const axisDepth = forward*Math.sin(heading) + side*Math.cos(heading)
  const viewTurn = axisDepth*(cos-1) - .95*sin
  const torsoHeading = Math.atan2(Math.sin(heading) + forward*viewTurn, Math.cos(heading) + side*viewTurn)

  const release = drop * (2 - drop)
  const restingGear = rigSpace(heading + .52, ground(side*30 + 9, forward*30, 3))
  const gear = (s, f, h) => betweenPoints(rig.gear(s, f, h), restingGear(s, f, h*.35), release)
  const hand = (arm, grip) => betweenPoints(grip, body(arm*(16 + 7*bend), fall === 'forward' ? 9 : 0, handHeight + arm*5), release)
  return { ...rig, pose, body, step: body, gear, hand, torsoHeading, chest: body(0,pose.lean,pose.hip+pose.chest-11) }
}

export function drawSoldier(c, type, p, rig, time, atlas) {
  c.imageSmoothingQuality = 'medium'
  const { pose, body, step, chest, gear, heading, gait } = rig, kit = costume(type,atlas,heading)
  const resting = p.idle && !p.heldBy
  const puff = resting ? .5 + .5 * Math.sin(time * 1.65 + (p.index || 0) * 2) : 0
  const restingHand = resting && body(7, 11 - 5*puff, pose.hip + 8 + 30*puff)
  const hands = [1,-1].map(side => {
    const shoulder = body(side*10,pose.waist+pose.lean-1,pose.hip+pose.chest-6)
    let hand = gear(0,side > 0 ? 9 : p.weapon === 'rifle' || !p.weapon ? 19 : 11,-1.4)
    if (p.climbing) hand = body(side*9, 7, 59 + side*8*Math.sin(p.lift*Math.PI*8))
    else if (resting) hand = side > 0 ? restingHand : body(-10, 7 + 4*Math.sin(time*1.4), pose.hip + 2)
    else if (p.hp <= 0 || p.heldProgress >= .94) hand = body(side*13,-7,3)
    else if (p.prone && p.moving && side < 0) hand = body(-12,23+Math.sin(gait*Math.PI/32)*7,3)
    if (rig.hand) hand = rig.hand(side, hand)
    const elbow = { x:(shoulder.x+hand.x)*.5-Math.sin(heading)*side*2,
      y:Math.max(shoulder.y,hand.y)+(p.prone ? 2 : 5.5) }
    return { shoulder, elbow, hand, depth:(hand.depth+shoulder.depth)*.5-chest.depth }
  }).sort((a,b) => a.depth-b.depth)
  for (const arm of hands) if (arm.depth < 0) drawArm(c,arm,kit)
  const gearBehind = Math.sin(heading) < -.12
  if (gearBehind && !resting && !p.climbing) equipment(c,p,gear,type,time)
  limbsAndBody(c,kit,body,pose,step,rig.torsoHeading === undefined ? kit : costume(type,atlas,rig.torsoHeading))
  if (!gearBehind && !resting && !p.climbing) equipment(c,p,gear,type,time)
  for (const arm of hands) if (arm.depth >= 0) drawArm(c,arm,kit)
  if (resting && !pose.falling) {
    const tip = { x: restingHand.x + 5.3, y: restingHand.y - 2 }
    line(c,restingHand,tip,1.8,'#ded4b3')
    plate(c,tip,1.3,1.2,puff > .78 ? '#ffb36a' : '#c37952')
    for (let i = 0; i < 3; i++) {
      const age = (time * .45 + i / 3 + p.index * .2) % 1
      const x = tip.x + age*7, y = tip.y - 2 - age*26
      c.beginPath()
      c.moveTo(x,y)
      c.bezierCurveTo(x-3,y-3,x+4,y-4,x+2,y-8)
      c.strokeStyle = 'rgba(230,232,212,' + (.48 * (1-age)) + ')'
      c.lineWidth = 1 + age*1.8
      c.stroke()
    }
  }
}

function harness(c) {
  const latch = {x:0,y:-4}
  for (const side of [-1,1]) {
    const anchor = {x:side*16,y:-27}, shoulder = {x:side*8.6,y:-28}
    const hipBolt = {x:side*17,y:0}
    line(c,anchor,shoulder,3.4,'#262c29')
    line(c,shoulder,latch,3.8,'#282d28')
    line(c,shoulder,latch,1.7,'#a1936e')
    line(c,hipBolt,latch,3.7,'#33372d')
    line(c,hipBolt,latch,1.6,'#948864')
    plate(c,anchor,1.4,1.4,'#959688')
    plate(c,hipBolt,1.3,1.3,'#939589')
  }
  c.fillStyle = '#d1c9a7'; c.fillRect(-2.6,-6.5,5.2,4.8)
  c.fillStyle = '#555c55'; c.fillRect(-1.3,-5.5,2.6,2.6)
}

export function drawFlightFighter(c, type, atlas, seat, time, progress, belted) {
  c.imageSmoothingQuality = 'medium'
  const pose = flightPose(seat,time,progress), heading = Math.PI/2-progress*1.25, body = rigSpace(heading)
  const reach = Math.sin(progress*Math.PI), kit = costume(type,atlas,heading)
  limbsAndBody(c,kit,body,pose)
  for (const side of [-1,1]) {
    const shoulder = body(side*10,1,23)
    const elbow = body(side*(14+reach*4),4,10+reach*8)
    const hand = body(side*(7+reach*16),11,3+reach*16)
    drawArm(c,{ shoulder, elbow, hand },kit)
  }
  if (belted) harness(c)
}
