const KEY = 'chepio-play.hospital.profiles.v1'
const SETTINGS = 'chepio-play.hospital.sound.v1'
let store
try { store = window.localStorage } catch { /* The browser may disable local storage. */ }
let entries = []
let active = ''
let sound = true
export let storageAvailable = Boolean(store)

const normalize = value => String(value ?? '').trim().slice(0, 24)
function reloadCards() {
  if (!store || !storageAvailable) return
  try {
    const saved = JSON.parse(store.getItem(KEY) || '{}')
    if (!Array.isArray(saved.profiles)) return
    entries = saved.profiles.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && p.name.trim()).map(p => ({
      id: p.id, name: normalize(p.name), actor: p.actor === 1 ? 1 : 0,
      best: Math.max(0, Number(p.best) || 0), shifts: Math.max(0, Number(p.shifts) || 0)
    }))
    active = entries.some(p => p.id === saved.active) ? saved.active : entries[0]?.id || ''
  } catch { /* An unreadable card file leaves the current session usable. */ }
}
reloadCards()
window.addEventListener('storage', e => { if (e.key === KEY) reloadCards() })
try { sound = store?.getItem(SETTINGS) !== 'off' } catch { storageAvailable = false }

function save() {
  try { store?.setItem(KEY, JSON.stringify({ version: 1, active, profiles: entries })) } catch { storageAvailable = false }
}
export const allProfiles = () => entries.slice()
export const currentProfile = () => entries.find(p => p.id === active)
export function chooseProfile(id) {
  reloadCards()
  if (!entries.some(p => p.id === id)) return
  active = id
  save()
}
export function putProfile(name, actor, id) {
  reloadCards()
  name = normalize(name)
  if (!name) return
  let p = entries.find(p => p.id === id)
  if (p) Object.assign(p, { name, actor })
  else {
    p = { id: globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2), name, actor, best: 0, shifts: 0 }
    entries.push(p)
  }
  active=p.id
  save()
  return p
}
export function finishProfile(id, score) {
  reloadCards()
  const p = entries.find(p => p.id === id)
  if (p) { p.best = Math.max(p.best, score); p.shifts++; save() }
}
export const hasSound = () => sound
export function toggleSound() {
  sound = !sound
  try { store?.setItem(SETTINGS, sound ? 'on' : 'off') } catch { storageAvailable = false }
  return sound
}
