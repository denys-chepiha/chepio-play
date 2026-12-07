export const FIELD = { width: 1720, height: 820, left: 164, right: 1678, top: 62, bottom: 758 }

export const FIGHTERS = {
  amber: { name: 'Янтарь', role: 'Штурмовик', color: '#ffc469', gear: '#b67a36', skin: '#9e664f', hp: 100, speed: 184, skill: 'Форсаж', detail: 'Ускоряет движение и стрельбу на 4 секунды.', cooldown: 9 },
  reef: { name: 'Риф', role: 'Защитник', color: '#83d9ec', gear: '#426f80', skin: '#b48261', hp: 130, speed: 161, skill: 'Купол', detail: 'На 4 секунды защищает себя и союзников рядом.', cooldown: 12 },
  spark: { name: 'Искра', role: 'Техник', color: '#cfabff', gear: '#75598d', skin: '#cd997a', hp: 90, speed: 195, skill: 'Разряд', detail: 'Оглушает часовых поблизости на 3 секунды.', cooldown: 9 },
  pulse: { name: 'Пульс', role: 'Медик', color: '#ace8a6', gear: '#688257', skin: '#805446', hp: 105, speed: 178, skill: 'Импульс', detail: 'Лечит отряд рядом и поднимает упавшего союзника.', cooldown: 11 }
}

export const FIGHTER_IDS = Object.keys(FIGHTERS)
export const COVERS = [
  { x: 314, y: 349, w: 42, h: 126, kind: 'bags', low: true },
  { x: 455, y: 180, w: 124, h: 45, kind: 'crate', low: true },
  { x: 463, y: 555, w: 160, h: 44, kind: 'bags', low: true },
  { x: 644, y: 333, w: 55, h: 133, kind: 'wall', low: false },
  { x: 805, y: 129, w: 46, h: 127, kind: 'bags', low: true },
  { x: 836, y: 489, w: 59, h: 114, kind: 'crate', low: true },
  { x: 995, y: 295, w: 40, h: 131, kind: 'wall', low: false },
  { x: 1074, y: 617, w: 142, h: 48, kind: 'bags', low: true },
  { x: 1216, y: 164, w: 131, h: 50, kind: 'crate', low: true },
  { x: 1270, y: 417, w: 49, h: 137, kind: 'wall', low: false },
  { x: 1444, y: 306, w: 42, h: 93, kind: 'bags', low: true },
  { x: 399, y: 94, w: 68, h: 60, kind: 'tower' },
  { x: 1006, y: 144, w: 68, h: 62, kind: 'tower' },
  { x: 1472, y: 87, w: 68, h: 60, kind: 'tower' },
  { x: 1107, y: 331, w: 143, h: 76, kind: 'station' },
  { x: 1543, y: 352, w: 49, h: 34, kind: 'cabinet' },
  { x: 1586, y: 391, w: 41, h: 31, kind: 'mast' }
]

export const RELAY = { x: 1570, y: 422, radius: 76 }
export const MAGAZINE = 18
export const WEAPONS = {
  rifle: { name: 'Автомат', capacity: MAGAZINE, interval: .23, damage: 23, reload: 1.15 },
  pistol: { name: 'Пистолет с глушителем', capacity: 9, interval: .32, damage: 27, reload: .8 },
  knife: { name: 'Нож', interval: .47 },
  pulse: { name: 'Импульсная граната', cooldown: 5, duration: .56, radius: 115 }
}
export const LOADOUT = Object.keys(WEAPONS)
export const GRAB_DURATION = .76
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
