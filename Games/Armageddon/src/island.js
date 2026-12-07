export const RELAY = { x: 4130, y: 440, radius: 76 }
export const FIELD = { width: RELAY.x + 190, height: 820, left: 164, right: RELAY.x + 148, top: 62, bottom: 758 }

export const FIGHTERS = {
  amber: { name: 'Янтарь', role: 'Штурмовик', color: '#ffc469', gear: '#b67a36', skin: '#9e664f', hp: 100, speed: 184, skill: 'Форсаж', detail: 'Ускоряет движение и стрельбу на 4 секунды.', cooldown: 9 },
  reef: { name: 'Риф', role: 'Защитник', color: '#83d9ec', gear: '#426f80', skin: '#b48261', hp: 130, speed: 161, skill: 'Купол', detail: 'На 4 секунды защищает себя и союзников рядом.', cooldown: 12 },
  spark: { name: 'Искра', role: 'Техник', color: '#cfabff', gear: '#75598d', skin: '#cd997a', hp: 90, speed: 195, skill: 'Разряд', detail: 'Оглушает часовых поблизости на 3 секунды.', cooldown: 9 },
  pulse: { name: 'Пульс', role: 'Медик', color: '#ace8a6', gear: '#688257', skin: '#805446', hp: 105, speed: 178, skill: 'Импульс', detail: 'Лечит отряд рядом и поднимает упавшего союзника.', cooldown: 11 }
}

export const FIGHTER_IDS = Object.keys(FIGHTERS)
export const SHORE_POST = [
  { x: 1690, y: 402, angle: .72, idle: 'seated' },
  { x: 1754, y: 456, angle: -1.27, idle: 'smoking' }
]
export const JUNGLE_EDGE = 2030
export const DECK_HEIGHT = 103
export const SEATED_DROP = 14
export const WATCHTOWERS = [
  { x: 2160, y: 230, w: 108, h: 60, kind: 'tower' },
  { x: 2860, y: 455, w: 110, h: 60, kind: 'tower' },
  { x: RELAY.x - 300, y: 238, w: 108, h: 60, kind: 'tower' }
]
export const ladderFoot = tower => ({ x: tower.x + tower.w * .31, y: tower.y + tower.h + 16 })

export const COVERS = [
  { x: 304, y: 436, w: 64, h: 44, kind: 'driftwood', low: true },
  { x: 965, y: 246, w: 81, h: 46, kind: 'hedgehog' },
  { x: 1040, y: 202, w: 266, h: 13, kind: 'wire' },
  { x: 1090, y: 524, w: 98, h: 54, kind: 'hedgehog' },
  { x: 1275, y: 333, w: 89, h: 46, kind: 'hedgehog' },
  { x: 1360, y: 202, w: 290, h: 13, kind: 'wire' },
  { x: 1396, y: 621, w: 98, h: 52, kind: 'hedgehog' },
  { x: 1480, y: 555, w: 183, h: 12, kind: 'wire' },
  { x: 1844, y: 190, w: 196, h: 14, kind: 'wire' },
  { x: 1844, y: 548, w: 174, h: 14, kind: 'wire' },
  ...WATCHTOWERS,
  { x: 2090, y: 533, w: 126, h: 37, kind: 'bags', low: true },
  { x: 2370, y: 162, w: 178, h: 80, kind: 'hut' },
  { x: 2452, y: 496, w: 82, h: 49, kind: 'crate', low: true },
  { x: 2640, y: 604, w: 183, h: 72, kind: 'barracks' },
  { x: 2690, y: 258, w: 68, h: 82, kind: 'wall' },
  { x: 2995, y: 146, w: 194, h: 77, kind: 'barracks' },
  { x: 3190, y: 415, w: 163, h: 78, kind: 'station' },
  { x: 3245, y: 633, w: 103, h: 39, kind: 'bags', low: true },
  { x: 3420, y: 177, w: 165, h: 73, kind: 'hut' },
  { x: RELAY.x - 400, y: 547, w: 104, h: 43, kind: 'crate', low: true },
  { x: RELAY.x - 125, y: 206, w: 91, h: 40, kind: 'bags', low: true },
  { x: RELAY.x - 27, y: 352, w: 49, h: 34, kind: 'cabinet' },
  { x: RELAY.x + 16, y: 391, w: 41, h: 31, kind: 'mast' }
]

export const COVER_HEIGHTS = {
  driftwood: 20, hedgehog: 82, wire: 46, bags: 31, crate: 43, wall: 51,
  hut: 110, barracks: 122, station: 92, tower: DECK_HEIGHT + 142, cabinet: 53, mast: 132
}
export const AIM_RANGE = 610
export const MAGAZINE = 18
export const WEAPONS = {
  rifle: { name: 'МП5 с глушителем', capacity: MAGAZINE, interval: .23, damage: 23, reload: 1.15 },
  pistol: { name: 'Пистолет с глушителем', capacity: 9, interval: .32, damage: 27, reload: .8 },
  knife: { name: 'Нож', interval: .47 },
  pulse: { name: 'Импульсная граната', cooldown: 5, duration: .56, radius: 115 }
}
export const LOADOUT = Object.keys(WEAPONS)
export const GRAB_DURATION = .76
export const GUARD_FALL_LIFETIME = 2.2
export const LANDING_DURATION = 10
// The opening uses screen widths for horizontal positions and seconds for its shared sound and picture cues.
export const FLYBY_SPEED = .43
export const DROP_DURATION = .76
export const flightX = time => -.235 + FLYBY_SPEED * time
export const dropTime = seat => .84 + seat * .42
// Cut from the tracking camera to the beach just before the first fighter exits at forty seconds.
export const BRIEFING_DURATION = 40 - dropTime(0)
export const landingClock = state => state.time - (state.briefing ? BRIEFING_DURATION : 0)
export function dropX(seat, progress) {
  return flightX(dropTime(seat)) + FLYBY_SPEED * DROP_DURATION * progress * (1 - .34 * progress)
}
export const STEP = 1 / 30
export const clamp = (n, low, high) => Math.max(low, Math.min(high, n))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
