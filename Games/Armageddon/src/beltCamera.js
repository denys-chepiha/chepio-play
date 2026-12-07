// Consts
import { COVER_HEIGHTS, DECK_HEIGHT, FIELD, clamp } from './island.js'

export const chestHeight = 52
export const guardHeadHeight = 74
const depthSpan = FIELD.bottom - FIELD.top
export const actorScale = y => .75 + .48 * (y - FIELD.top) / depthSpan
export const coverHeight = r => COVER_HEIGHTS[r.kind] * actorScale(r.y + r.h)

export function viewports(count, width, height) {
  if (count === 1) return [{ x: 0, y: 0, w: width, h: height }]
  if (count === 2 && height > width) return [0, 1].map(i => ({ x: 0, y: height * i / 2, w: width, h: height / 2 }))
  const rows = count > 2 ? 2 : 1
  return Array.from({ length: count }, (_, i) => ({
    x: (i % 2) * width / 2, y: Math.floor(i / 2) * height / rows,
    w: count === 3 && i === 2 ? width : width / 2, h: height / rows
  }))
}

export function beltCamera(rect, targetX) {
  const scale = Math.min(rect.w / 336, Math.max(rect.w / 950, rect.h / 500))
  const width = rect.w / scale, height = rect.h / scale
  return {
    rect, scale, width, height, left: clamp(targetX - width * .40, 0, Math.max(0, FIELD.width - width)),
    far: height * .47, band: height * .40
  }
}

export function floorY(camera, y) {
  return camera.far + (y - FIELD.top) / depthSpan * camera.band
}

export function feetY(camera, body) {
  return floorY(camera, body.y) - (body.lift || 0) * DECK_HEIGHT * actorScale(body.y)
}

// Aim on the same upright figure plane used to draw torsos and sights.
export function worldAim(camera, screenX, screenY, lift = 0) {
  const { rect, scale, left, far, band } = camera
  const height = chestHeight + lift * DECK_HEIGHT
  const depth = ((screenY - rect.y) / scale - far + .75 * height) / (band - .48 * height)
  return { x: left + (screenX - rect.x) / scale, y: FIELD.top + depth * depthSpan }
}

export function aimAngle(camera, dx, dy, lift = 0) {
  const verticalScale = (camera.band - .48 * (chestHeight + lift * DECK_HEIGHT)) / depthSpan
  return Math.atan2(dy / verticalScale, dx)
}
