// Domain
import { floorY } from './beltCamera.js'
// Consts
import { FIELD, JUNGLE_EDGE, clamp } from './island.js'

// The atlas contains two 1024 px sheets packed side by side.
const sprites = {
  grove: [55, 12, 440, 492], branch: [527, 37, 466, 462],
  hut: [15, 642, 484, 317], barracks: [513, 599, 503, 360],
  hedgehog: [1042, 26, 456, 467], wire: [1540, 141, 494, 245],
  broadleaf: [1024, 508, 512, 495], thicket: [1537, 529, 510, 467]
}

export function jungleSprite(c, atlas, name, x, y, w, h, flip = false) {
  if (!atlas?.naturalWidth) return
  c.save()
  c.translate(flip ? x + w : x, y)
  if (flip) c.scale(-1, 1)
  c.drawImage(atlas, ...sprites[name], 0, 0, w, h)
  c.restore()
}

export function jungleEdge(c, cam, atlas) {
  const { left, width, height, far } = cam
  if (left + width < JUNGLE_EDGE - 150) return
  const start = JUNGLE_EDGE - 130 - left
  const soil = c.createLinearGradient(start, 0, start + 630, 0)
  soil.addColorStop(0, '#4b4c2800')
  soil.addColorStop(.55, '#796a4458')
  soil.addColorStop(1, '#565337a3')
  c.fillStyle = soil
  c.beginPath()
  c.moveTo(start, height)
  for (let x = start; x <= width + 40; x += 38) {
    c.lineTo(x, far - 10 + Math.sin((x + left) * .014) * 6)
  }
  c.lineTo(width + 40, height)
  c.fill()

  // Join the patches of undergrowth as the thin coastal grove gives way to forest.
  for (let i = 1; JUNGLE_EDGE + i * 119 < FIELD.width + 180; i++) {
    const x = JUNGLE_EDGE + i * 119 - left
    if (x < -180 || x > width + 180) continue
    const density = Math.min(1, i / 5)
    const w = 88 + density * 130 + (i * 13 % 40)
    const h = w * (.37 + (i % 3) * .08)
    jungleSprite(c, atlas, 'thicket', x - w / 2, far + 12 - h, w, h, i % 2 === 0)
  }
  for (let i = 0; JUNGLE_EDGE + i * 114 < FIELD.width + 190; i++) {
    const worldX = JUNGLE_EDGE + i * 114 + Math.sin(i * 5) * 28
    const x = worldX - left
    if (x < -245 || x > width + 140) continue
    const tree = i > 1 && (i % 4 === 2 || i % 4 === 3)
    const h = (123 + (i * 43 % 78) + (tree ? 30 : 0)) * Math.min(1, .65 + i * .12)
    const w = h * (.82 + (i % 3) * .17)
    const ground = far + 14 + Math.sin(i * 2.4) * 8
    jungleSprite(c, atlas, tree ? 'broadleaf' : 'grove', x - w / 2, ground - h, w, h, i % 3 === 1)
  }

  // Sparse fallen leaves accumulate along both verges, leaving the worn central trail open.
  c.save()
  for (let i = Math.max(0, Math.floor((left - JUNGLE_EDGE) / 32)); JUNGLE_EDGE + i * 32 < Math.min(FIELD.width, left + width + 32); i++) {
    const x = JUNGLE_EDGE + i * 32 - left, depth = i % 3 ? 110 + i * 23 % 150 : 584 + i * 37 % 150
    const y = floorY(cam, depth)
    c.fillStyle = ['#594b2e8c', '#9d8c518c', '#6c622d9c'][i % 3]
    c.beginPath()
    c.ellipse(x, y, 4 + i % 5, 1.45, Math.sin(i) * .47, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

export function nearBranches(c, cam, atlas, time, reduced) {
  if (!atlas?.naturalWidth || cam.left + cam.width < JUNGLE_EDGE - 140) return
  const { left, width, height } = cam
  const focus = left + width * .4
  for (let i = 0; i < 9; i++) {
    const anchor = JUNGLE_EDGE + i * 307 + Math.sin(i * 3.7) * 57
    const speed = reduced ? 1 : 1.26 + (i % 3) * .09
    const x = (anchor - focus) * speed + width * .4
    const span = Math.min(width * .53, 174 + i * 31 % 88)
    if (x < -span || x > width + span) continue
    const h = Math.min(height * .33, span * .74)
    c.save()
    const sway = reduced ? 0 : Math.sin(time * .65 + i) * .022
    c.translate(x, -h * .20)
    c.rotate(sway)
    jungleSprite(c, atlas, 'branch', -span * .5, 0, span, h, i % 2 === 1)
    c.restore()
    if (i % 2 === 0) {
      const lower = clamp(span * .54, 45, height * .17)
      jungleSprite(c, atlas, 'thicket', x + span*.17, height - lower, span, lower * 1.65, i % 4 === 0)
    }
  }
}
