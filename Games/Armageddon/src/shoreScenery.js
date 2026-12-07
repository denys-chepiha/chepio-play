// Components
import { polygon } from './fighterAnimation.js'
import { jungleEdge, jungleSprite } from './jungleScenery.js'
import { featheredSurface, SURFACE_FADE, waterSurface } from './sea.js'
// Domain
import { actorScale, coverHeight, feetY, floorY } from './beltCamera.js'
// Consts
import { FIELD, RELAY, SHORE_POST, ladderFoot } from './island.js'

export function oval(c, x, y, rx, ry, color) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fill()
}

function line(c, x, y, xx, yy, color, width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(xx, yy)
  c.stroke()
}

export function paintBay(c, image, width, height, pan, zoom = 1) {
  if (image?.naturalWidth) {
    const factor = Math.max(width / image.width, height / image.height) * zoom
    const sourceW = width / factor, sourceH = height / factor
    c.drawImage(image, (image.width - sourceW) * pan, (image.height - sourceH) * .8, sourceW, sourceH, 0, 0, width, height)
  } else {
    const sky = c.createLinearGradient(0, 0, 0, height)
    sky.addColorStop(0, '#52737d')
    sky.addColorStop(.71, '#edb68d')
    sky.addColorStop(.72, '#628b8b')
    sky.addColorStop(1, '#305962')
    c.fillStyle = sky
    c.fillRect(0, 0, width, height)
  }
}

export function paintSand(c, image, width, height, offset = 0, span = 1) {
  if (image?.naturalWidth) {
    const sand = featheredSurface(image)
    c.drawImage(sand, offset * sand.width, 0, span * sand.width, sand.height, 0, 0, width, height)
  } else {
    const sand = c.createLinearGradient(0, 0, 0, height)
    sand.addColorStop(0, '#b6b49500')
    sand.addColorStop(SURFACE_FADE, '#b6b495')
    sand.addColorStop(.4, '#c7af86')
    sand.addColorStop(1, '#998969')
    c.fillStyle = sand
    c.fillRect(0, 0, width, height)
  }
}

const sandTiles = new WeakMap()

function repeatingSand(image) {
  if (sandTiles.has(image)) return sandTiles.get(image)
  const blend = Math.round(image.width * .12)
  const tile = document.createElement('canvas'), edge = document.createElement('canvas')
  tile.width = image.width - blend
  edge.width = blend
  tile.height = edge.height = image.height
  const tc = tile.getContext('2d'), ec = edge.getContext('2d')
  tc.drawImage(image, -blend, 0)
  ec.drawImage(image, 0, 0)
  const mask = ec.createLinearGradient(0, 0, blend, 0)
  mask.addColorStop(0, 'transparent')
  mask.addColorStop(1, '#000')
  ec.globalCompositeOperation = 'destination-in'
  ec.fillStyle = mask
  ec.fillRect(0, 0, blend, edge.height)
  tc.drawImage(edge, tile.width - blend, 0)
  const sand = featheredSurface(tile)
  sandTiles.set(image, sand)
  return sand
}

export function shore(c, camera, images, t) {
  const { width: w, height: h, left, far } = camera, edge = far - .075 * h
  const sandHeight = h - edge
  paintBay(c, images.bay, w, edge + 3, .18 + .62 * left / FIELD.width)
  waterSurface(c, images.water, 0, edge * .86, w, edge * .14 + sandHeight * SURFACE_FADE + 2, t, left / FIELD.width)
  if (images.sand?.naturalWidth) {
    const tile = 2070, sand = repeatingSand(images.sand)
    for (let i = Math.floor(left / tile); i * tile < left + w; i++) {
      c.drawImage(sand, i * tile - left, edge, tile + .4, sandHeight)
    }
  } else {
    c.save()
    c.translate(0, edge)
    paintSand(c, null, w, sandHeight)
    c.restore()
  }
  jungleEdge(c, camera, images.jungle)
}

const materials = {
  bags: ['#9b9873', '#6f7054', '#585c45'], crate: ['#8c8260', '#64694e', '#495341'],
  wall: ['#b2ad93', '#888a78', '#696f63'], tower: ['#899080', '#656f64', '#47594e'],
  mast: ['#a1a48e','#727c71','#4d6058'], cabinet: ['#808d7b', '#58685e', '#3e524a'], station: ['#8c9180', '#697265', '#495d53']
}

function solid(c, x, front, rear, w, height, side, colors) {
  const back = rear - height, lip = front - height, right = x + w - side
  polygon(c, colors[2], [right,front,x+w,rear,x+w,back,right,lip])
  polygon(c, colors[0], [x,lip,x+side,back,x+w,back,right,lip])
  polygon(c, colors[1], [x,front,x,lip,right,lip,right,front])
  line(c, x, lip, right, lip, '#e6d5aa9a', 1.1)
  line(c, right, lip, right, front, '#3a463a99', 1)
}

function relayMast(c, cx, y, height, size, live) {
  c.save(); c.translate(cx,y); c.scale(size,size)
  const h=height/size, foot=14
  for (let i=0;i<6;i++) {
    const t=i/6, next=(i+1)/6, a=foot*(1-t)+2*t, b=foot*(1-next)+2*next
    const base=-h*t, top=-h*next
    line(c,a,base,b+4,top-3,'#354e4a',2)
    line(c,a+5,base-3,b,top,'#9b9d81',1.4)
    line(c,-a,base,b,top,'#52695f',2.2)
    line(c,a,base,-b,top,'#82907c',1.7)
    line(c,-a,base,a,base,'#677765',1.5)
  }
  line(c,foot+5,-3,6,-h-3,'#87937d',2.2)
  line(c,-foot,0,-2,-h,'#a8a78d',3)
  line(c,foot,0,2,-h,'#354f49',3.3)
  line(c,0,-h*.67,-10,-h*.81,'#354f49',3)
  c.beginPath(); c.ellipse(-11,-h*.81,13,6,-.86,0,Math.PI*2); c.fillStyle='#b9b99b'; c.fill(); c.strokeStyle='#5e746c'; c.lineWidth=2; c.stroke()
  line(c,-12,-h*.81,-18,-h*.88,'#485a50',1.8)
  oval(c,0,-h-2,2.7,2.7,live?'#ed936f':'#525e59')
  c.restore()
}

function driftwood(c, x, y, w, h) {
  c.save()
  c.translate(x, y)
  c.scale(w / 75, h / 20)
  polygon(c, '#736043', [0,-5,9,-10,28,-11,19,-20,24,-19,36,-12,58,-16,75,-14,68,-7,42,-5,22,0,4,-1])
  polygon(c, '#b29a73', [2,-6,16,-10,38,-10,62,-14,73,-13,58,-10,30,-7,12,-4])
  line(c, 11,-3,53,-9,'#574d3a',1.8)
  line(c, 33,-8,56,-11,'#ccba90',1.2)
  c.restore()
}

function hedgehog(c, atlas, x, front, w, h, flip) {
  oval(c,x+w*.53,front-2,w*.49,h*.08,'#534b3a58')
  if (atlas?.naturalWidth) {
    jungleSprite(c, atlas, 'hedgehog', x-3, front-h, w+6, h, flip)
  } else {
    line(c,x+w*.12,front-4,x+w*.8,front-h,'#51534d',9)
    line(c,x+w*.18,front-h,x+w*.85,front-1,'#716955',10)
    line(c,x+w*.22,front,x+w*.82,front-h*.62,'#444a46',7)
  }
}

function wireFence(c, atlas, x, ground, width, h) {
  const count = Math.max(1, Math.round(width / 125)), span = width / count
  for (let i = 0; i < count; i++) {
    const post = x + i * span
    if (atlas?.naturalWidth) {
      jungleSprite(c, atlas, 'wire', post-1, ground-h, span+2, h, i % 2 === 1)
    } else {
      for (const t of [0,.5,1]) line(c,post+t*span,ground,post+t*span-1,ground-h,'#6a5945',3)
      for (const t of [.4,.8]) line(c,post,ground-h*t,post+span,ground-h*t,'#54564b',1.3)
    }
  }
}

export function paintRestSeat(c, cam, images) {
  const seat = SHORE_POST[0], x = seat.x - cam.left, y = floorY(cam, seat.y), s = actorScale(seat.y)
  if (x < -40 || x > cam.width + 40) return
  solid(c, x-19*s, y-1, y-6*s, 31*s, 18*s, 4*s, materials.crate)
  if (images.crate?.naturalWidth) c.drawImage(images.crate, x-20*s, y-22*s, 33*s, 23*s)
}

function towerFrame(c, cam, tower, image) {
  const x = tower.x - cam.left, w = tower.w, foot = ladderFoot(tower), s = actorScale(foot.y)
  const bottom = floorY(cam, foot.y), deck = feetY(cam, { y: foot.y, lift: 1 }), eave = deck - 88*s
  if (image?.naturalWidth) {
    const split = Math.round(image.height * .55)
    c.drawImage(image, 0, split, image.width, image.height-split, x, deck-1, w, bottom-deck+1)
  } else {
    for (const t of [.09,.89]) line(c,x+w*t,deck,x+w*t,bottom,'#61513d',6*s)
    for (const t of [.23,.39]) line(c,x+w*t,deck,x+w*t,bottom,'#8e7753',3*s)
    for (let y = deck+6*s; y < bottom; y += 12*s) line(c,x+w*.23,y,x+w*.39,y,'#675c46',2.5*s)
    line(c,x+w*.08,deck,x+w*.89,bottom,'#61513d',4*s)
  }
  for (const t of [.12,.87]) {
    line(c,x+w*t,deck,x+w*t,eave,'#504c38',5*s)
    line(c,x+w*t-1.7*s,deck,x+w*t-1.7*s,eave,'#a0875b',1.4*s)
  }
  polygon(c,'#b2976c',[x,deck,x+w*.1,deck-6*s,x+w,deck-6*s,x+w*.92,deck+1])
  c.fillStyle='#594d3b'
  c.fillRect(x,deck,w*.92,4*s)
  if (image?.naturalWidth) c.drawImage(image,0,0,image.width,image.height*.28,x-5*s,eave-54*s,w+10*s,59*s)
  else polygon(c,'#665c45',[x-4,eave,x+w*.28,eave-17*s,x+w*.8,eave-17*s,x+w+4,eave])
}

export function paintTowerRail(c, cam, tower) {
  const x = tower.x - cam.left, w = tower.w
  if (x + w < 0 || x > cam.width) return
  const foot = ladderFoot(tower), deck = feetY(cam, { y: foot.y, lift: 1 }), s = actorScale(foot.y)
  for (const t of [.04,.21,.42,.71,.94]) line(c,x+w*t,deck+2*s,x+w*t,deck-21*s,'#68553d',3.3*s)
  for (const [a,b] of [[.035,.22],[.41,.95]]) {
    line(c,x+w*a,deck-20*s,x+w*b,deck-20*s,'#6e563c',3.6*s)
    line(c,x+w*a,deck-21*s,x+w*b,deck-21*s,'#c7a375',1.15*s)
  }
}

export function paintCover(c, cam, r, images, towerDestroyed) {
  const image = images[r.kind]
  const x = r.x - cam.left, front = floorY(cam, r.y + r.h), rear = floorY(cam, r.y)
  const size = actorScale(r.y + r.h), h = coverHeight(r), side = Math.min(r.w * .17, 13 * size)
  const colors = materials[r.kind]
  if (r.kind === 'hedgehog') return hedgehog(c, images.jungle, x, front, r.w, h, r.x % 2 === 0)
  if (r.kind === 'wire') return wireFence(c, images.jungle, x, front, r.w, h)
  polygon(c, '#3a453c47', [x-2,front+1,x+r.w-side,front+3,x+r.w+17,rear+6,x+r.w,rear-1])
  if (r.kind === 'driftwood') return driftwood(c, x, front, r.w, h)
  if (r.kind === 'tower') return towerFrame(c, cam, r, image)
  if (r.kind === 'hut' || r.kind === 'barracks') {
    if (images.jungle?.naturalWidth) jungleSprite(c, images.jungle, r.kind, x - 5, rear - h, r.w + 10, front - rear + h)
    else solid(c, x, front, rear, r.w, h, side, materials.crate)
    return
  }
  if (r.kind === 'mast') {
    const plinth = 33 * size
    solid(c, x, front, rear, r.w, plinth, side, colors)
    const concrete = images.wall
    if (concrete?.naturalWidth) {
      c.save(); c.globalAlpha=.72
      c.drawImage(concrete,concrete.width*.64,concrete.height*.51,concrete.width*.21,concrete.height*.31, x,front-plinth,r.w-side,plinth)
      c.restore()
    }
    c.save(); c.translate(x + r.w * .5, front - plinth - 1)
    if (towerDestroyed) c.transform(1, .06, -.72, .12, 0, 0)
    relayMast(c,0,0,h-plinth,size,!towerDestroyed)
    c.restore()
    return
  }
  if (r.kind === 'station' && image?.naturalWidth) {
    solid(c, x, front, rear, r.w, 12 * size, side, colors)
    c.drawImage(image, x - 3, rear - h + 2, r.w + 6, front - rear + h - 4)
    return
  }
  solid(c, x, front, rear, r.w, h, side, colors)
  const face = r.w - side
  if (image?.naturalWidth) {
    // Stamp the texture onto the facing wall. The roof and receding side keep the full footprint.
    c.save(); c.beginPath(); c.rect(x, front - h, face, h); c.clip()
    const iw = image.naturalWidth, ih = image.naturalHeight
    const cropW = Math.min(iw * .9, ih * face / h * 1.1)
    c.drawImage(image, (iw-cropW)*.48, ih*.05, cropW, ih*.91, x, front - h, face, h)
    c.restore()
    // Map an independent material pass onto the top plane from its near edge to its far edge.
    const depth = front-rear
    c.save(); c.transform(1,0,-side/depth,1,x,front-h)
    if (r.kind === 'bags') {
      const rows = Math.max(1, Math.ceil(depth / 7)), cols = Math.max(1, Math.ceil(face / 32))
      const tw = face/cols, th = depth/rows
      c.beginPath(); c.rect(0,-depth,face,depth+1); c.clip()
      for (let j=0;j<rows;j++) for (let i=-1;i<cols;i++) {
        const offset=j%2 ? tw*.45 : 0
        c.drawImage(image,iw*.18,ih*.07,iw*.40,ih*.53,i*tw+offset,-depth+j*th,tw+1,th*1.35)
      }
    } else {
      const crate = r.kind==='crate'
      c.globalAlpha=crate ? .75 : .68
      c.drawImage(image,iw * (crate ? .24 : .58), ih * (crate ? .16 : .53), iw * (crate ? .36 : .28),ih*.26,0,-depth,face,depth)
      c.globalAlpha=1
      if (crate) {
        for (const a of [.18,.80]) {
          c.fillStyle='#504c3a'; c.fillRect(face*a,-depth,4,depth)
          c.fillStyle='#b49b6a'; c.fillRect(face*a+.5,-depth,1.3,depth)
        }
        line(c,0,-depth*.52,face,-depth*.52,'#4e4f3880',1)
      } else {
        for(const a of [.14,.77]) oval(c,face*a,-depth*.68,1.5,1.05,'#55594d')
      }
    }
    c.restore()
  } else if (r.kind === 'cabinet') {
    line(c, x+face*.62,front-3,x+face*.62,front-h+3,colors[2],1.6)
    for (let i=0;i<5;i++) line(c,x+5,front-h+8+i*2.7,x+face*.48,front-h+8+i*2.7,'#35463e',1)
    c.fillStyle='#b9cc99'; c.fillRect(x+face*.73,front-h+8,4,3)
  }
}

export function paintRelay(c, cam, state) {
  const x = RELAY.x - cam.left, y = floorY(cam, RELAY.y)
  const live = state.phase === 'relay' || state.phase === 'won'
  c.save()
  c.translate(x, y)
  c.strokeStyle = live ? '#ecffad' : '#808d71'
  c.lineWidth = 2
  c.setLineDash([6, 5])
  c.beginPath()
  c.ellipse(0, 0, RELAY.radius, RELAY.radius * cam.band / (FIELD.bottom - FIELD.top), 0, 0, Math.PI * 2)
  c.stroke()
  c.setLineDash([])
  if (state.relay > 0) {
    c.strokeStyle = '#d6fa95'
    c.lineWidth = 4
    c.beginPath()
    c.ellipse(0, 0, RELAY.radius - 3, (RELAY.radius - 3) * cam.band / (FIELD.bottom - FIELD.top), 0, -Math.PI / 2, -Math.PI / 2 + state.relay * Math.PI * 2)
    c.stroke()
  }
  c.restore()
}
