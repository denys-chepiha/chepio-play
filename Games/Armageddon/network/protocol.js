// Consts
import { AIM_RANGE, LOADOUT, clamp } from '../src/island.js'

export const ROOM_PATH = '/api/armageddon/rooms/'
export const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const ACTIONS = ['cover', 'jump', 'skill', 'reload', 'swap', 'crawl']

export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join('')
}

export function validCode(value) {
  return typeof value === 'string' && value.length === 6 && [...value].every(c => ALPHABET.includes(c))
}

export function parseInput(message) {
  if (![message.mx, message.my, message.angle].every(Number.isFinite)) return null
  const input = {
    mx: clamp(message.mx, -1, 1), my: clamp(message.my, -1, 1),
    equip: LOADOUT.includes(message.equip) ? message.equip : null,
    headTarget: typeof message.headTarget === 'string' && message.headTarget.length <= 48 ? message.headTarget : null,
    angle: Math.atan2(Math.sin(message.angle), Math.cos(message.angle)),
    reach: Number.isFinite(message.reach) ? clamp(message.reach, 1, AIM_RANGE) : AIM_RANGE, fire: message.fire === true
  }
  for (const action of ACTIONS) input[action] = message[action] === true
  return input
}
