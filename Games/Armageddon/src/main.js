// Components
import Controls from './Controls.js'
import FlightBriefing from './FlightBriefing/FlightBriefing.js'
import IslandView from './IslandView.js'
// Domain
import { nearCover, nearLadder } from './geometry.js'
import { createMission, finishLanding, knifeContact, neutralInput, skipBriefing, stepMission } from './mission.js'
import smoothFrame from './smoothFrame.js'
// Services
import GuestSession from './GuestSession.js'
import RoomClient from './RoomClient.js'
import { muteAudio, quietField, resetAudio, soundField, wakeAudio } from './fieldAudio.js'
import { registerOffline } from '../../../platform/offline.js'
// Styles
import './lobby.css'
import './battle.css'
// Consts
import { ACTIONS, validCode } from '../network/protocol.js'
import { portraits } from './art.js'
import { BRIEFING_DURATION, COVERS, FIGHTERS, FIGHTER_IDS, LANDING_DURATION, RELAY, SHORE_POST, STEP, WEAPONS, distance, landingClock } from './island.js'

const el = id => document.getElementById(id)
const dialog = el('dialog'), canvas = el('island')
if (import.meta.env.MODE === 'armageddon') {
  for (const link of document.querySelectorAll('a[href="../../"]')) link.href = 'https://chepio-play.vercel.app/'
}
const view = new IslandView(canvas)
const flightBriefing = new FlightBriefing(el('flight-briefing'))
const fighters = new Map()
const objectives = { beach: 'Пройдите береговой пост', station: 'Освободите базу в джунглях', outpost: 'Снимите охрану радиовышки', relay: 'Уничтожьте радиовышку', won: 'Радиовышка уничтожена', lost: 'Сигнал потерян' }
let selected = 'amber', network = false, connecting = false, room = '', roster = [], host = '', localId = ''
let localPlay = false, guest = null, round = 0, localIds = []
const seatFighters = [...FIGHTER_IDS]
let state = null, previous = null, receivedAt = 0, lastSend = 0, lastFrame = 0
let modal = '', muted = false, lastPhase = ''
const ended = () => state?.phase === 'won' || state?.phase === 'lost'
const active = () => Boolean(state) && state.phase !== 'landing' && !ended() && !dialog.open && !document.hidden
const setText = (node, text) => { if (node.textContent !== text) node.textContent = text }

function status(text = '') {
  el('network-status').hidden = !text
  el('network-status').textContent = text
}

function renderRoster() {
  const myFighter = roster.find(p => p.id === localId)?.fighter
  if (myFighter && room) selected = myFighter
  for (const [id, btn] of fighters) {
    btn.setAttribute('aria-pressed', String(id === selected))
    btn.disabled = connecting || Boolean(room && roster.some(p => p.id !== localId && p.fighter === id))
  }
  const f = FIGHTERS[selected]
  document.querySelector('.skill-note').style.setProperty('--fighter', f.color)
  el('skill-name').textContent = f.skill
  el('skill-description').textContent = f.detail
  el('mode-tabs').hidden = Boolean(room)
  el('solo-tab').setAttribute('aria-pressed', String(!network && !localPlay))
  el('local-tab').setAttribute('aria-pressed', String(localPlay))
  el('net-tab').setAttribute('aria-pressed', String(network))
  el('solo-panel').hidden = network || localPlay
  el('local-panel').hidden = !localPlay
  if (localPlay) renderLocalSetup()
  el('net-panel').hidden = !network || Boolean(room)
  el('room-panel').hidden = !room
  for (const id of ['create-room', 'join-room', 'room-code', 'solo-tab', 'local-tab','net-tab']) el(id).disabled = connecting
  if (!room) return
  el('invite-code').textContent = room
  el('squad').replaceChildren(...roster.map(p => {
    const item = document.createElement('li')
    item.textContent = FIGHTERS[p.fighter].name + (p.id === localId ? ' · вы' : '') + (p.id === host ? ' · ведущий' : '')
    return item
  }))
  const start = el('room-start')
  start.disabled = localId !== host
  start.firstChild.textContent = localId === host ? 'Начать миссию' : 'Ожидаем ведущего'
}

function pickSeat(seat, fighter) {
  const other = seatFighters.indexOf(fighter)
  seatFighters[other] = seatFighters[seat]
  seatFighters[seat] = fighter
  selected = seatFighters[0]
}

function renderLocalSetup() {
  const count = Number(el('local-count').value)
  el('local-squad').replaceChildren(...seatFighters.slice(1,count).map((fighter,i) => {
    const label = document.createElement('label'), select = document.createElement('select')
    label.textContent = 'Игрок ' + (i+2)
    for (const id of FIGHTER_IDS) select.add(new Option(FIGHTERS[id].name,id))
    select.value = fighter
    select.onchange = () => {
      pickSeat(i+1,select.value)
      renderRoster()
      el('local-squad').querySelectorAll('select')[i].focus()
    }
    label.append(select)
    return label
  }))
  const touch = matchMedia('(any-pointer:coarse)').matches
  const missing = touch ? 0 : Math.max(0,count-2-controls.connected.length)
  el('local-start').disabled = missing > 0
  el('local-devices').textContent = missing ? 'Для этого состава подключите ещё геймпадов: ' + missing + '. Нажмите кнопку на каждом.'
    : touch ? 'У каждого игрока свои стики и кнопки в его части экрана.' : 'Игрок 1 — WASD и мышь. Игрок 2 — стрелки и Enter. Можно играть на геймпадах.'
}

for (const id of FIGHTER_IDS) {
  const f = FIGHTERS[id], btn = document.createElement('button')
  btn.className = 'fighter'
  btn.style.setProperty('--fighter', f.color)
  btn.setAttribute('aria-label', f.name + ', ' + f.role + '. ' + f.skill + '. ' + f.detail)
  btn.innerHTML = '<img alt=""><span class="fighter-check"><svg><use href="#i-check"/></svg></span><span class="fighter-label"><strong></strong><small></small></span>'
  btn.querySelector('img').src = portraits[id]
  btn.querySelector('strong').textContent = f.name
  btn.querySelector('small').textContent = f.role
  btn.addEventListener('click', () => {
    if (room) client.send({ type: 'select', fighter: id })
    else { if (localPlay) pickSeat(0,id); else selected = id; renderRoster() }
  })
  fighters.set(id, btn)
  el('fighters').append(btn)
}

function mode(value) {
  localPlay = value === 'local'; network = value === 'network'
  if (localPlay) pickSeat(0,selected)
  status(); renderRoster()
}
el('solo-tab').onclick = () => mode('solo')
el('local-tab').onclick = () => mode('local')
el('net-tab').onclick = () => mode('network')
el('local-count').onchange = renderLocalSetup

function switchToField() {
  closeDialog()
  el('briefing').hidden = true; el('battle').hidden = false
  document.body.style.overflow = 'hidden'
  controls.setSeats(localIds.length)
  view.motion.clear(); view.cameras = []; resetAudio()
  previous = null; guest = null; lastSend = 0; lastPhase = ''
  el('battle').classList.toggle('split',localIds.length > 1)
  prepareSeatHud()
  canvas.focus({ preventScroll: true })
  syncLanding()
}

function briefing() {
  closeDialog()
  resetAudio()
  state = null; previous = null; guest = null
  controls.setSeats(1)
  el('battle').hidden = true; el('briefing').hidden = false
  document.body.style.overflow = ''
  renderRoster()
  const focus = room ? (localId === host ? 'room-start' : 'leave-room') : network ? 'create-room' : localPlay ? 'local-count' : 'solo-start'
  el(focus).focus({ preventScroll: true })
  refresh()
}

function exitRoom() {
  client.leave()
  room = ''; localId = ''; host = ''; roster = []; connecting = false
  status(); briefing()
}

function startLocalMission(withBriefing) {
  const squad = localPlay ? seatFighters.slice(0,Number(el('local-count').value)) : [selected]
  localIds = squad.map((_,i) => 'local' + (i+1))
  localId = localIds[0]
  wakeAudio()
  state = createMission(squad.map((fighter,i) => ({ id: localIds[i], fighter })), true, withBriefing)
  switchToField()
}

function syncLanding() {
  const intro = state?.phase === 'landing', changed = el('landing-ui').hidden === intro
  const inFlight = flightBriefing.update(state)
  const flightChanged = el('landing-ui').classList.contains('in-flight') !== inFlight
  el('landing-ui').classList.toggle('in-flight', inFlight)
  setText(el('skip-landing'), inFlight ? 'К высадке' : 'Пропустить')
  el('landing-ui').hidden = !intro
  el('battle').classList.toggle('landing',intro)
  el('skip-landing').hidden = Boolean(room && localId !== host)
  if (!changed && !flightChanged) return
  controls.reset()
  if (intro) {
    el('announcement').textContent = inFlight ? 'Полёт к Меридиану. Командир на связи.' : 'Высадка. Отряд покидает вертолёт и плывёт к берегу.'
    if (!el('skip-landing').hidden) el('skip-landing').focus({preventScroll:true})
  } else canvas.focus({preventScroll:true})
}

el('skip-landing').onclick = () => {
  if (state?.phase !== 'landing') return
  const inFlight = landingClock(state) < 0
  if (room) client.send({ type: inFlight ? 'skipBriefing' : 'land', round })
  else { if (inFlight) skipBriefing(state); else finishLanding(state); syncLanding() }
}

function onPacket(message) {
  if (message.type === 'welcome') {
    connecting = false; room = message.code; localId = message.id; status()
  } else if (message.type === 'roster') {
    host = message.host; roster = message.members
    if (!message.playing && state) briefing()
    renderRoster()
    if (state?.phase === 'landing') syncLanding()
    if (ended() && modal === 'result') resultDialog()
  } else if (message.type === 'state') {
    const first = !state || round !== message.round
    previous = state; state = message.state; receivedAt = performance.now(); round = message.round
    if (first) { localIds = [localId]; switchToField() }
    if (state.phase !== 'landing') {
      if (!guest && message.inputAcks) guest = new GuestSession(localId,round,input => client.send(input))
      guest?.receive(state,message.inputAcks?.[localId],receivedAt)
    }
    syncLanding()
    if (ended() && modal !== 'result') resultDialog()
  }
}

const client = new RoomClient(onPacket, reason => { exitRoom(); status(reason) })
function connect(key) {
  if (connecting || room) return
  connecting = true; renderRoster(); status('Подключение к комнате…'); wakeAudio()
  client.connect(key, selected)
}
el('solo-start').onclick = () => startLocalMission(true)
el('local-start').onclick = () => startLocalMission(true)
el('create-room').onclick = () => connect('new')
el('join-form').onsubmit = e => {
  e.preventDefault()
  const code = el('room-code').value.trim().toUpperCase()
  if (!validCode(code)) { status('Введите шесть латинских букв или цифр из кода комнаты.'); el('room-code').focus(); return }
  connect(code)
}
el('room-code').oninput = e => { e.target.value = e.target.value.toUpperCase() }
el('leave-room').onclick = exitRoom
el('room-start').onclick = () => { wakeAudio(); client.send({ type: 'start', landing: true }) }
el('copy-code').onclick = async () => {
  try { await navigator.clipboard.writeText(room); status('Код скопирован.') }
  catch { const sel = getSelection(), range = document.createRange(); range.selectNodeContents(el('invite-code')); sel.removeAllRanges(); sel.addRange(range); status('Код выделен. Скопируйте его или продиктуйте друзьям.') }
}

function closeDialog() {
  if (dialog.open) dialog.close()
  modal = ''
}

function openDialog(kind, title, copy, buttons, dismiss = true) {
  if (state) quietField()
  modal = kind
  el('modal-title').textContent = title
  el('close-dialog').hidden = !dismiss
  const content = el('modal-content')
  content.replaceChildren()
  if (copy) { const p = document.createElement('p'); p.className = 'modal-copy'; p.textContent = copy; content.append(p) }
  const actions = document.createElement('div')
  actions.className = 'dialog-actions'
  for (const [label, action, primary] of buttons) {
    const btn = document.createElement('button'); btn.className = primary ? 'primary' : 'secondary'
    btn.textContent = label; btn.onclick = action; actions.append(btn)
  }
  content.append(actions)
  if (!dialog.open) dialog.showModal()
  actions.querySelector('button')?.focus()
}

function resume() {
  closeDialog(); controls.reset()
  if (state) {
    const target = state.phase === 'landing' && !el('skip-landing').hidden ? el('skip-landing') : canvas
    target.focus({ preventScroll: true })
  }
  wakeAudio()
}

function pause() {
  if (!state || ended()) return
  controls.reset()
  if (room) stopRoomInput()
  openDialog('pause', room ? 'Меню отряда' : 'Пауза', room ? 'Миссия продолжается у отряда.' : '', [
    ['Продолжить', resume, true], ['Управление', bindings],
    ...(!room ? [['Начать миссию заново', () => startLocalMission(false)]] : []),
    [muted ? 'Включить звук' : 'Выключить звук', () => { muted = !muted; muteAudio(muted); pause() }],
    [room ? 'Покинуть комнату' : 'К выбору бойца', room ? exitRoom : briefing]
  ])
}

function bindings() {
  openDialog('controls', 'Управление', 'Нажмите любую кнопку подключённого геймпада, чтобы браузер его обнаружил.', [
    [state ? 'К миссии' : 'К отряду', state ? resume : closeDialog, true]
  ])
  const list = document.createElement('dl')
  list.className = 'binding-list'
  for (const [label, keys] of [
    ['Движение', 'WASD / левый стик'], ['Прицел', localPlay ? 'Мышь / правый стик' : 'Мышь или IJKL / правый стик'],
    ['Атака / бросок', 'ЛКМ или F / RT · R2'], ['Укрыться / отойти', 'E / A · ×'], ['Прыжок / перелезть', 'Пробел / B · ○'],
    ['Подняться / спуститься по лестнице', 'E у лестницы вышки / A · ×'],
    ['Крестовина', '↑ МП5 · ↓ пистолет · → нож · ← граната'],
    ['Выбрать снаряжение', localPlay ? '1–4 / крестовина геймпада' : 'Стрелки или 1–4 / крестовина геймпада'],
    ['МП5 ↔ пистолет', 'Y / Y · △'], ['Ползти / встать','C / нажатие левого стика'],
    ['Захват', 'Атака с ножом рядом с часовым со спины'], ['Перезарядить', 'R / X · □'], ['Способность', 'Q / LB · L1'], ['Меню', 'Esc / Menu · Options'],
    ...(localPlay ? [['Игрок 2 · движение и прицел','Стрелки / IJKL'],['Атака и быстрый обмен','Enter / U'], ['Выбор снаряжения','7 / 8 / 9 / 0 или Num 8 / 2 / 6 / 4'], ['Ползти / встать','Левый Shift или Num 5'],
      ['Укрытие и прыжок','/ и правый Shift'],['Перезарядка и способность','O / P']] : [])
  ]) {
    const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd')
    dt.textContent = label; dd.textContent = keys; row.append(dt, dd); list.append(row)
  }
  el('modal-content').querySelector('.dialog-actions').before(list)
}

function resultDialog() {
  const won = state.phase === 'won', seconds = Math.floor(state.time-(state.startedAt || 0))
  const elapsed = Math.floor(seconds / 60) + ' мин ' + seconds % 60 + ' с'
  const buttons = []
  if (!room) buttons.push(['Попробовать ещё раз', () => startLocalMission(won), true])
  else if (host === localId) {
    if (!won) buttons.push(['Повторить высадку', () => client.send({ type: 'retry', round }), true])
    buttons.push(['Собрать отряд снова', () => client.send({ type: 'again' }), won])
  }
  buttons.push([room ? 'Покинуть комнату' : 'К выбору бойца', room ? exitRoom : briefing, !buttons.length])
  const note = won ? 'Союзные войска начали высадку на Меридиане.' : 'Отряд потерял связь с берегом.'
  openDialog('result', objectives[state.phase], note + ' Часовых пройдено — ' + state.kills + '. Время — ' + elapsed + '.'
    + (room && host !== localId ? ' Следующую высадку запускает ведущий.' : ''), buttons, false)
}

function dismiss() {
  if (modal === 'result') return
  if (state) resume()
  else closeDialog()
}
el('controls').onclick = bindings
el('pause').onclick = pause
el('close-dialog').onclick = dismiss
dialog.addEventListener('cancel', e => { e.preventDefault(); dismiss() })

function familyLabel(family) {
  el('pad-status').textContent = family ? 'Геймпад подключён · ' + family : 'Клавиатура и мышь · Геймпад'
  if (localPlay && !state) renderLocalSetup()
}
const controls = new Controls(canvas, active, back => {
  if (!back) pause()
  else if (dialog.open) dismiss()
}, familyLabel)
familyLabel('')

function weaponPad(seat) {
  const pad = el('loadout-template').content.firstElementChild.cloneNode(true)
  pad.setAttribute('aria-label','Выбор оружия · игрок ' + (seat+1))
  for (const btn of pad.children) {
    btn.setAttribute('aria-pressed','false')
    const select = () => { if (active()) controls.equip[seat] = btn.dataset.slot }
    btn.addEventListener('pointerdown', e => { if (e.button===0) { e.preventDefault(); select() } })
    btn.addEventListener('click', e => { if (e.detail === 0) select() })
  }
  return pad
}

const soloPad = weaponPad(0)
el('solo-loadout').append(soloPad)

function showSlot(pad, slot) {
  if (pad.dataset.selected === slot) return
  pad.dataset.selected = slot
  for (const button of pad.children) button.setAttribute('aria-pressed',String(button.dataset.slot === slot))
}

function grabHint(p, enemies, seat = 0) {
  if (p.weapon !== 'knife' || p.hp <= 0 || p.jump || p.grab || !knifeContact(p, enemies)?.behind) return ''
  const key = controls.padSeats[seat] != null ? 'RT / R2' : matchMedia('(any-pointer:coarse)').matches ? 'Правый стик' : seat === 1 ? 'Enter' : 'F'
  return key + ' · Захват'
}

function ladderHint(p, seat = 0) {
  if (p.climbing) return p.climbing > 0 ? 'Подъём по лестнице' : 'Спуск по лестнице'
  if (p.jump || (p.tower == null && !nearLadder(p))) return ''
  const key = controls.padSeats[seat] != null ? (controls.family === 'PlayStation' ? '×' : 'A')
    : matchMedia('(any-pointer:coarse)').matches ? 'А' : seat === 1 ? '/' : 'E'
  return key + (p.tower != null ? ' · Спуститься' : ' · Подняться на вышку')
}

function stock(p) {
  const item = WEAPONS[p.weapon] || WEAPONS.rifle
  if (p.weapon === 'knife') return p.grab ? 'Захват' : 'Ближний бой'
  if (p.weapon === 'pulse') return p.gearTime > 0 ? Math.ceil(p.gearTime) + ' с' : 'Готова'
  return p.reloadTime > 0 ? 'Перезарядка' : p.ammo + ' / ' + item.capacity
}

function prepareSeatHud() {
  const root = el('seat-hud')
  root.hidden = localIds.length < 2
  root.replaceChildren()
  if (root.hidden) return
  for (const [i,id] of localIds.entries()) {
    const pane = document.createElement('div')
    pane.className = 'seat-readout'
    pane.innerHTML = '<p><b></b><span></span><small></small></p>'
    pane.prepend(weaponPad(i))
    const p = state.players.find(member => member.id === id)
    pane.style.setProperty('--seat',FIGHTERS[p.fighter].color)
    const touch = el('touch-controls').cloneNode(true)
    touch.removeAttribute('id'); touch.className = 'seat-touch'
    touch.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'))
    controls.bindTouch(touch,i); pane.append(touch)
    root.append(pane)
  }
}

function splitHud(s) {
  const nodes = el('seat-hud').children
  view.cameras.forEach((cam,i) => {
    const p = s.players.find(member => member.id === localIds[i]), pane = nodes[i]
    const f = FIGHTERS[p.fighter], gun = WEAPONS[p.weapon] || WEAPONS.rifle
    const r = cam.rect
    const bounds = [r.x,r.y,r.w,r.h].join(',')
    if (pane.dataset.bounds !== bounds) {
      pane.dataset.bounds = bounds
      Object.assign(pane.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'})
    }
    setText(pane.querySelector('b'),'P' + (i+1) + ' · ' + f.name + ' · ' + Math.ceil(p.hp) + '/' + f.hp)
    showSlot(pane.firstElementChild,p.weapon)
    setText(pane.querySelector('span'),gun.name + ' · ' + stock(p))
    setText(pane.querySelector('small'), p.hp<=0 ? 'Нужна помощь' : grabHint(p,s.enemies,i) || ladderHint(p,i) || f.skill + (p.skillTime ? ' · ' + Math.ceil(p.skillTime) + ' с' : ''))
  })
}

function hud(s, p) {
  const f = FIGHTERS[p.fighter], hp = Math.ceil(p.hp)
  if (el('hud-face').getAttribute('src') !== portraits[p.fighter]) el('hud-face').setAttribute('src', portraits[p.fighter])
  setText(el('hud-name'), f.name.toUpperCase())
  setText(el('health'), hp > 0 ? hp + ' / ' + f.hp : 'Нужна помощь')
  document.querySelector('.health-track i').style.width = hp / f.hp * 100 + '%'
  el('battle').style.setProperty('--fighter', f.color)
  const gun = WEAPONS[p.weapon] || WEAPONS.rifle
  const family = controls.family, skillKey = family === 'PlayStation' ? 'L1' : family ? 'LB' : 'Q'
  showSlot(soloPad,p.weapon)
  setText(el('weapon'),gun.name)
  setText(el('rounds'),stock(p))
  setText(el('ability'), skillKey + ' · ' + f.skill + (p.skillTime > 0 ? ' · ' + Math.ceil(p.skillTime) + ' с' : ''))
  const approach = s.phase === 'beach' && p.x < SHORE_POST[0].x - 355
  const title = approach ? 'Идите вдоль берега' : objectives[s.phase]
  setText(el('objective'), title)
  const detail = approach ? (p.x < 850 ? 'На восток, вдоль прибоя →' : 'Через полосу заграждений →')
    : s.phase === 'relay' ? distance(p, RELAY) <= RELAY.radius ? 'Уничтожение · ' + Math.round(s.relay * 100) + '%' : 'К радиовышке на востоке →'
    : ['beach', 'station', 'outpost'].includes(s.phase) ? 'Часовые на посту · ' + s.enemies.filter(e => !e.sector || e.sector === s.phase).length : ''
  setText(el('objective-detail'), detail)
  const cover = p.cover || nearCover(p)
  const key = family === 'PlayStation' ? ['×', '○'] : family ? ['A', 'B'] : ['E', 'Пробел']
  const grab = grabHint(p,s.enemies)
  const cue = !hp ? 'Союзник рядом может поднять вас' : p.grab ? 'Захват' : grab || ladderHint(p) || (p.prone ? (family ? 'L3' : 'C') + ' · Встать' : cover && !p.jump
    ? p.cover ? key[0] + ' · Отойти' + (COVERS[cover.index].low ? '   ' + key[1] + ' · Перелезть' : '') : key[0] + ' · Укрыться' : '')
  el('near-hint').hidden = !cue
  setText(el('near-hint'), cue)
  if (lastPhase !== title) { el('announcement').textContent = title; lastPhase = title }
  if (localIds.length > 1) splitHud(s)
}

function advanceLocal(dt) {
  const inputs = {}
  if (active()) for (const [i,p] of state.players.entries()) inputs[p.id] = controls.read(p,view,i)
  // Sample on every display frame. A long frame uses bounded simulation steps and consumes each button edge once.
  let remaining = dt
  while (remaining > .000001) {
    const span = Math.min(STEP,remaining)
    stepMission(state,inputs,span)
    remaining -= span
    if (remaining > .000001) for (const sample of Object.values(inputs)) {
      for (const action of ACTIONS) sample[action] = false
      sample.equip = null
    }
  }
}

function frame(now) {
  const dt = Math.min(.12, (now - (lastFrame || now)) / 1000)
  lastFrame = now; controls.poll()
  if (state) {
    const me = state.players.find(p => p.id === localId)
    let current
    if (!room && !dialog.open && !document.hidden && !ended()) {
      advanceLocal(dt)
      syncLanding()
      if (ended()) resultDialog()
    }
    if (state.phase === 'landing') {
      const end = (state.briefing ? BRIEFING_DURATION : 0) + LANDING_DURATION
      const time = room ? Math.min(end,state.time + (now-receivedAt)/1000) : state.time
      current = { ...state,time }
      view.draw(current,localIds,dt)
    } else if (me) {
      if (guest) {
        const input = active() ? controls.read(guest.displayed || me, view) : null
        current = guest.frame(input, dt, now)
      } else if (room && active() && (now - lastSend >= 32 || controls.actions[0].size || controls.equip[0])) {
        client.send({ type: 'input', ...controls.read(me, view) }); lastSend = now
      }
      current ??= room ? smoothFrame(previous, state, (now - receivedAt) / 1000) : state
      view.draw(current,localIds,dt); hud(state,guest?.displayed || me)
    }
    if (current) soundField(current,localIds,!dialog.open && !document.hidden && !ended())
  }
  requestAnimationFrame(frame)
}

function stopRoomInput() {
  if (guest) guest.stop()
  else client.send({ type: 'input', ...neutralInput() })
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  quietField(); controls.reset()
  if (room && state) stopRoomInput()
  else if (state && !ended() && !dialog.open) pause()
})
window.addEventListener('pagehide', () => { quietField(); if (room || connecting) exitRoom() })
const refresh = registerOffline('../../', () => !state && !room && !connecting && !dialog.open && document.activeElement !== el('room-code'))
renderRoster()
requestAnimationFrame(frame)
