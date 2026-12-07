// Consts
import { FIELD, clamp } from './island.js'

export const chestHeight = 52
const depthSpan = FIELD.bottom - FIELD.top
export const actorScale = y => .75 + .48 * (y - FIELD.top) / depthSpan
const heights = { wall: 51, bags: 31, crate: 43, tower: 147, station: 92, cabinet: 53, mast: 132 }
export const coverHeight = r => heights[r.kind] * actorScale(r.y + r.h)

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

// Aim on the same upright figure plane used to draw torsos and tracers.
export function worldAim(camera, screenX, screenY) {
  const { rect, scale, left, far, band } = camera
  const depth = ((screenY - rect.y) / scale - far + .75 * chestHeight) / (band - .48 * chestHeight)
  return { x: left + (screenX - rect.x) / scale, y: FIELD.top + depth * depthSpan }
}

export function aimAngle(camera, dx, dy) {
  const verticalScale = (camera.band - .48 * chestHeight) / depthSpan
  return Math.atan2(dy / verticalScale, dx)
}
