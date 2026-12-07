// Domain
import { neutralInput } from './mission.js'
// Consts
import { AIM_RANGE } from './island.js'

const keyActions = { KeyE: 'cover', Space: 'jump', KeyQ: 'skill', KeyR: 'reload', KeyY: 'swap', KeyC: 'crawl' }
const secondActions = { Slash: 'cover', ShiftRight: 'jump', KeyP: 'skill', KeyO: 'reload', KeyU: 'swap', ShiftLeft: 'crawl', Numpad5: 'crawl' }
const arrowEquip = { ArrowUp: 'rifle', ArrowDown: 'pistol', ArrowRight: 'knife', ArrowLeft: 'pulse' }
const digitEquip = { Digit1: 'rifle', Digit2: 'pistol', Digit3: 'knife', Digit4: 'pulse' }
const secondEquip = { Digit7: 'rifle', Digit8: 'pistol', Digit9: 'knife', Digit0: 'pulse', Numpad8: 'rifle', Numpad2: 'pistol', Numpad6: 'knife', Numpad4: 'pulse' }
const padEquip = [[12, 'rifle'], [13, 'pistol'], [15, 'knife'], [14, 'pulse']]
const gameKeys = new Set([...Object.keys(keyActions), ...Object.keys(digitEquip), 'KeyI','KeyJ','KeyK','KeyL', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const extraKeys = new Set([...Object.keys(secondActions), ...Object.keys(secondEquip), 'KeyI','KeyJ','KeyK','KeyL','Enter','Numpad0'])
const faceActions = ['cover', 'jump', 'reload', 'swap', 'skill']
const down = (pad, n) => Boolean(pad?.buttons[n]?.pressed || pad?.buttons[n]?.value > .45)

export function stick(x = 0, y = 0, dead = .18) {
  const length = Math.hypot(x, y)
  if (length <= dead) return { x: 0, y: 0 }
  const strength = Math.min(1, (length - dead) / (1 - dead))
  return { x: x * strength / length, y: y * strength / length }
}

export function padFamily(pad) {
  if (!pad) return ''
  if (/045e|xbox|xinput/i.test(pad.id)) return 'Xbox'
  return /054c|dualsense|dualshock|playstation|^wireless controller/i.test(pad.id) ? 'PlayStation' : 'Xbox'
}

function moveFocus(dx, dy) {
  const root = document.querySelector('dialog[open]') || document
  const items = [...root.querySelectorAll('button:enabled,input:enabled,select:enabled,a[href]')].filter(el => el.getClientRects().length)
  const active = document.activeElement
  if (!items.includes(active)) { (items.find(el => el.matches('.fighter[aria-pressed=true],.primary')) || items[0])?.focus(); return }
  const rect = active.getBoundingClientRect()
  const center = r => [r.x + r.width / 2, r.y + r.height / 2]
  const [x, y] = center(rect)
  let best, score = Infinity
  for (const el of items) {
    if (el === active) continue
    const [ex, ey] = center(el.getBoundingClientRect())
    const along = (ex - x) * dx + (ey - y) * dy
    const across = Math.abs((ey - y) * dx - (ex - x) * dy)
    if (along < 4 || across > along * 2 + 70) continue
    if (along + across * 2.8 < score) { best = el; score = along + across * 2.8 }
  }
  best?.focus()
}

export default class Controls {
  constructor(canvas, active, onMenu, onFamily) {
    this.active = active
    this.onMenu = onMenu
    this.onFamily = onFamily
    this.keys = new Set()
    this.actions = Array.from({ length: 4 }, () => new Set())
    this.equip = Array(4).fill(null)
    this.previous = new Map()
    this.connected = []
    this.seats = 1
    this.padSeats = []
    this.family = ''
    this.angles = [0,0,0,0]
    this.touch = Array.from({length:4},() => ({ move:{x:0,y:0}, aim:{x:0,y:0} }))
    this.stickNodes = []
    this.reset()
    window.addEventListener('keydown', e => {
      if (e.code === 'Escape' && !document.querySelector('dialog[open]') && active()) { e.preventDefault(); onMenu(); return }
      if (!active() || !(gameKeys.has(e.code) || (this.seats > 1 && extraKeys.has(e.code)))) return
      e.preventDefault()
      this.keys.add(e.code)
      if (!e.repeat) {
        const slot = digitEquip[e.code] || (this.seats === 1 && arrowEquip[e.code])
        if (slot) this.equip[0] = slot
        if (this.seats > 1 && secondEquip[e.code]) this.equip[1] = secondEquip[e.code]
      }
      if (!e.repeat && keyActions[e.code]) this.actions[0].add(keyActions[e.code])
      if (!e.repeat && this.seats > 1 && secondActions[e.code]) this.actions[1].add(secondActions[e.code])
      if (!e.repeat && e.code === 'KeyF') this.actions[0].add('fire')
      if (!e.repeat && this.seats > 1 && ['Enter','Numpad0'].includes(e.code)) this.actions[1].add('fire')
    })
    window.addEventListener('keyup', e => this.keys.delete(e.code))
    window.addEventListener('blur', () => this.reset())
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') this.mouse = { x: e.clientX, y: e.clientY }
    })
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !active()) return
      this.mouse = { x: e.clientX, y: e.clientY }
      this.firing = true
      this.mousePressed = true
      canvas.setPointerCapture(e.pointerId)
    })
    const release = () => { this.firing = false }
    canvas.addEventListener('pointerup', release)
    canvas.addEventListener('lostpointercapture', release)
    this.bindTouch(document.getElementById('touch-controls'),0)
  }

  bindTouch(group,seat) {
    const sticks = group.querySelectorAll('.stick')
    this.bindStick(sticks[0],'move',seat)
    this.bindStick(sticks[1],'aim',seat)
    for (const btn of group.querySelectorAll('[data-action]')) {
      btn.addEventListener('pointerdown', e => { e.preventDefault(); if (this.active()) this.actions[seat].add(btn.dataset.action) })
      btn.addEventListener('click', e => { if (!e.detail && this.active()) this.actions[seat].add(btn.dataset.action) })
    }
  }

  reset() {
    this.keys.clear()
    this.headTargets = Array(4).fill(null)
    this.equip.fill(null)
    for (const actions of this.actions) actions.clear()
    this.firing = false; this.mousePressed = false; this.mouse = null
    this.stickNodes = this.stickNodes.filter(({el}) => el.isConnected)
    for (const { el, name,seat } of this.stickNodes) {
      el.firstElementChild.style.transform = ''
      this.touch[seat][name] = { x: 0, y: 0 }
    }
  }

  setSeats(count) {
    this.seats = count
    this.padSeats = Array(count).fill(null)
    this.angles.fill(0)
    this.assignPads()
    this.reset()
  }

  assignPads() {
    // Keep a connected pad on its seat when another pad joins or leaves.
    this.padSeats = this.padSeats.map(index => this.connected.some(p => p.index === index) ? index : null)
    const pads = this.connected.filter(p => !this.padSeats.includes(p.index))
    const empty = Array.from({ length: this.seats }, (_, i) => i).filter(i => this.padSeats[i] == null)
    const seats = empty.slice(-Math.min(pads.length, empty.length))
    for (let i = 0; i < pads.length && i < seats.length; i++) this.padSeats[seats[i]] = pads[i].index
  }

  bindStick(el, name, seat) {
    let pointer = null
    this.stickNodes.push({ el, name, seat })
    const move = e => {
      if (pointer !== e.pointerId) return
      const b = el.getBoundingClientRect()
      const v = stick((e.clientX - b.left - b.width / 2) / (b.width * .4), (e.clientY - b.top - b.height / 2) / (b.height * .4), .08)
      this.touch[seat][name] = v
      el.firstElementChild.style.transform = 'translate(' + v.x * 23 + 'px,' + v.y * 23 + 'px)'
    }
    el.addEventListener('pointerdown', e => {
      if (pointer !== null || !this.active()) return
      e.preventDefault(); pointer = e.pointerId; el.setPointerCapture(pointer); move(e)
    })
    el.addEventListener('pointermove', move)
    el.addEventListener('lostpointercapture', () => {
      pointer = null; this.touch[seat][name] = { x: 0, y: 0 }; el.firstElementChild.style.transform = ''
    })
  }

  poll() {
    let pads = []
    try { pads = Array.from(navigator.getGamepads?.() || []) } catch { /* The embedding browser can restrict gamepads. */ }
    const next = pads.filter(p => p?.connected && p.mapping === 'standard')
    const changed = this.connected.length !== next.length || next.some((p,i) => this.connected[i]?.index !== p.index)
    this.connected = next
    if (changed) {
      this.assignPads()
      for (const index of this.previous.keys()) if (!next.some(p => p.index === index)) this.previous.delete(index)
      this.family = padFamily(next[0]); this.onFamily(this.family)
    }
    const playing = this.active()
    for (const pad of next) {
      const current = Array.from({ length: 16 }, (_, i) => down(pad, i))
      const prior = this.previous.get(pad.index) || []
      const pressed = i => current[i] && !prior[i]
      this.previous.set(pad.index, current)
      const seat = this.padSeats.indexOf(pad.index)
      if (playing && seat >= 0) {
        faceActions.forEach((action, i) => { if (pressed(i)) this.actions[seat].add(action) })
        for (const [i, slot] of padEquip) if (pressed(i)) this.equip[seat] = slot
        if (pressed(10)) this.actions[seat].add('crawl')
        if (pressed(9)) this.onMenu()
      } else if (!playing && pad === next[0]) this.navigate(pad,pressed)
    }
  }

  navigate(pad, pressed) {
    const nav = [[14, -1, 0], [15, 1, 0], [12, 0, -1], [13, 0, 1]]
    for (const [i, dx, dy] of nav) if (pressed(i)) {
      const field = document.activeElement
      if (dx && field?.matches('select')) {
        field.selectedIndex = Math.max(0, Math.min(field.length - 1, field.selectedIndex + dx))
        field.dispatchEvent(new Event('change'))
      } else moveFocus(dx, dy)
    }
    const axis = stick(pad.axes[0], pad.axes[1], .45)
    if (Math.hypot(axis.x, axis.y) > .3 && !this.navHeld) {
      if (Math.abs(axis.x) > Math.abs(axis.y)) moveFocus(Math.sign(axis.x), 0)
      else moveFocus(0, Math.sign(axis.y))
      this.navHeld = true
    }
    if (Math.hypot(axis.x, axis.y) < .15) this.navHeld = false
    if (pressed(0)) {
      if (document.activeElement?.matches('button:enabled,a[href],input')) {
        document.activeElement.click()
      } else {
        moveFocus(1, 0)
      }
    }
    if (pressed(1) || pressed(9)) this.onMenu(true)
  }

  read(player, view, seat = 0) {
    const result = neutralInput(), k = code => Number(this.keys.has(code))
    const pad = this.connected.find(p => p.index === this.padSeats[seat])
    const left = stick(pad?.axes[0], pad?.axes[1]), right = stick(pad?.axes[2], pad?.axes[3], .16)
    const first = seat === 0, second = seat === 1
    const touch = this.touch[seat]
    const arrowsX = k('ArrowRight')-k('ArrowLeft'), arrowsY = k('ArrowDown')-k('ArrowUp')
    result.mx = left.x + touch.move.x + (first ? k('KeyD')-k('KeyA') : second ? arrowsX : 0)
    result.my = left.y + touch.move.y + (first ? k('KeyS')-k('KeyW') : second ? arrowsY : 0)
    const dirX = second || this.seats === 1 ? k('KeyL')-k('KeyJ') : 0
    const dirY = second || this.seats === 1 ? k('KeyK')-k('KeyI') : 0
    const point = first && this.mouse && view.worldPoint(this.mouse.x, this.mouse.y, seat, player.lift)
    let angle = this.angles[seat]
    if (point) {
      angle = Math.atan2(point.y - player.y, point.x - player.x)
      this.headTargets[seat] = point.headTarget
      result.reach = Math.max(1, Math.min(AIM_RANGE, Math.hypot(point.x - player.x, point.y - player.y)))
    } else if (result.mx || result.my) {
      angle = Math.atan2(result.my,result.mx)
      this.headTargets[seat] = null
    }
    for (const aim of [{ x: dirX,y: dirY },right,touch.aim]) if (aim.x || aim.y) {
      const direction = view.stickAim(aim.x, aim.y, seat, player)
      angle = direction.angle
      this.headTargets[seat] = direction.headTarget
      result.reach = AIM_RANGE
      if (first) this.mouse = null
    }
    result.angle = this.angles[seat] = angle
    result.headTarget = this.headTargets[seat] ?? null
    result.fire = down(pad,7) || Math.hypot(touch.aim.x,touch.aim.y)>.3 || (first && (Boolean(point && (this.firing || this.mousePressed)) || this.keys.has('KeyF')))
      || (second && (this.keys.has('Enter') || this.keys.has('Numpad0')))
    for (const action of this.actions[seat]) result[action] = true
    this.actions[seat].clear()
    result.equip = this.equip[seat]
    this.equip[seat] = null
    if (first) this.mousePressed = false
    return result
  }
}
