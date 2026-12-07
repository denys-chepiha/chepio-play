// Components
import { icon, titleArt } from './art.js'
import HospitalGame from './HospitalGame.js'
import { byId, escapeText, button, modal, closeModal, requestClose, say, chime } from './ui.js'
// Domain
import { actors, actorImage } from './catalog.js'
// Services
import { allProfiles, currentProfile, chooseProfile, putProfile, hasSound, toggleSound, storageAvailable } from './profiles.js'
// Styles
import './shell.css'
import './scenes.css'

let game = null
let editId, formActor = 0, page = 0
const guide = [
  { title: 'Найди вызов', text: 'У двери звенит колокольчик. Коснись двери, затем пациента в палате.', icons: ['bell','bed','hand'] },
  { title: 'Помоги пациенту', text: 'Пациент покажет, что болит. Найди предмет с такой же картинкой.', icons: ['knee','patch','heart'] },
  { title: 'Меняй этажи', text: 'Лифт отвезёт тебя на другой этаж. Когда в нём каталка, нажми на дверь лестницы.', icons: ['lift','stairs','up'] },
  { title: 'Собери звёзды', text: 'За помощь ты получаешь звёзды. Когда солнце зайдёт, смена закончится.', icons: ['sun','heart','star'] }
]

byId('brand-mark').innerHTML = icon('gamepad')
byId('close').innerHTML = icon('close')
byId('pause').innerHTML = icon('pause')
byId('full').innerHTML = icon('full')
function updateSound() {
  const control = byId('sound')
  control.innerHTML = icon(hasSound() ? 'sound' : 'mute')
  control.setAttribute('aria-pressed', String(hasSound()))
  control.setAttribute('aria-label', hasSound() ? 'Выключить звук' : 'Включить звук')
  control.title = control.getAttribute('aria-label')
}
function home() {
  game?.destroy()
  game = null
  closeModal()
  const doctor = currentProfile()
  byId('shell').className = 'home-shell'
  byId('top-hud').innerHTML = ''
  byId('pause').hidden = true
  byId('stage').innerHTML = '<section class="scene-frame menu-scene" aria-label="Главное меню">'+
    '<div class="menu-art"></div><div class="menu-fade"></div>'+
    '<div class="menu-stack"><div class="title-lockup"><i class="twinkle t1"></i><i class="twinkle t2"></i><h1>'+titleArt()+'</h1><div class="ribbon"><span>Маленький доктор</span></div></div>'+
    '<div class="menu-actions">'+button('play','play','Играть','gold primary-play')+button('guide','book','Как играть','cream')+'</div></div>'+
    '<button class="garden-doctor" data-action="greet" aria-label="Поздороваться с доктором"><span class="speech-heart">'+icon('heart')+'</span><img src="'+actorImage(doctor?.actor || 0)+'" alt=""></button>'+
    '<div class="menu-weather">'+icon('sun')+'<span>08:00</span></div></section>'
  byId('footer').innerHTML = '<div class="home-footer">'+
    '<button class="profile-foot" data-action="profiles"><span class="profile-face"><img src="./art/'+actors[doctor?.actor || 0]+'-face.webp" alt=""></span><span class="foot-copy"><small>Карточка доктора</small><strong>'+escapeText(doctor?.name || 'Выбрать доктора')+'</strong></span><span class="mini-chevron">›</span></button>'+
    '<div class="fact"><span class="fact-icon">'+icon('building')+'</span><span class="foot-copy"><small>Больница</small><strong>5 этажей</strong></span></div>'+
    '<div class="fact"><span class="fact-icon">'+icon('clock')+'</span><span class="foot-copy"><small>Смена</small><strong>08:00 – 18:00</strong></span></div>'+
    '<div class="fact record"><span class="fact-icon">'+icon('star')+'</span><span class="foot-copy"><small>Рекорд</small><strong>'+(doctor?.best || 0)+' очков</strong></span></div></div>'
}

function profiles() {
  if (!allProfiles().length) { profileForm(); return }
  const list = allProfiles().map(p => '<div class="doctor-card"><button class="select-doctor" data-action="start" data-id="'+escapeText(p.id)+'"><img src="./art/'+actors[p.actor]+'-face.webp" alt=""><span><strong>'+escapeText(p.name)+'</strong><small>'+icon('star')+' '+p.best+'</small></span>'+icon('play')+'</button><button class="square edit-doctor" data-action="edit" data-id="'+escapeText(p.id)+'" aria-label="Изменить имя '+escapeText(p.name)+'">'+icon('edit')+'</button></div>').join('')
  modal('profiles','<div class="modal-emblem">'+icon('case')+'</div><h2 id="dialog-title">Выбери доктора</h2><div class="doctor-list">'+list+'</div>'+button('new','add','Новый доктор','cream wide'),closeModal)
}
function profileForm(id) {
  const p = allProfiles().find(p => p.id === id)
  editId = p?.id
  formActor = p?.actor || 0
  const title = p ? 'Карточка доктора' : 'Новый доктор'
  const choices = [0,1].map(a => '<button type="button" class="avatar-choice" data-action="avatar" data-actor="'+a+'" aria-label="Образ доктора '+(a+1)+'" aria-pressed="'+(formActor === a)+'"><img src="./art/'+actors[a]+'-face.webp" alt=""><span>'+icon('check')+'</span></button>').join('')
  modal('form','<div class="modal-emblem">'+icon('case')+'</div><h2 id="dialog-title">'+title+'</h2><form id="profile-form"><div class="avatars">'+choices+'</div><label for="doctor-name">Имя доктора</label><input id="doctor-name" name="name" maxlength="24" autocomplete="off" placeholder="Например, Саша" value="'+escapeText(p?.name || '')+'" required><p class="storage-note" '+(storageAvailable?'hidden':'')+'>Браузер разрешает сохранить карточку только до закрытия страницы.</p><button id="submit-name" class="game-button gold wide" type="submit" '+(p?'':'disabled')+'>'+icon(p?'check':'play')+'<span>'+(p?'Сохранить':'Начать смену')+'</span></button></form>',() => allProfiles().length ? profiles() : closeModal())
}
function start(id) {
  chooseProfile(id)
  const p = currentProfile()
  if (!p) return
  const tablet = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) >= 600
  if (tablet && !document.fullscreenElement && !document.webkitFullscreenElement && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone) {
    const enter = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
    if (enter) { try { Promise.resolve(enter.call(document.documentElement)).catch(() => {}) } catch { /* The header also provides a user-initiated control. */ } }
  }
  closeModal()
  game?.destroy()
  game = new HospitalGame(p, { home, replay: () => start(p.id), guide: () => showGuide(0) })
  game.start()
}
function showGuide(index) {
  page = index
  const item = guide[index]
  const next = index === guide.length-1 ? button('guide-done','check','Понятно','gold') : button('guide-next','play','Дальше','gold')
  modal('guide','<div class="guide-pages" aria-label="Страница '+(index+1)+' из 4">'+guide.map((_,i)=>'<i class="'+(i===index?'on':'')+'"></i>').join('')+'</div><h2 id="dialog-title">'+item.title+'</h2><div class="guide-pictures">'+item.icons.map(s=>'<span>'+icon(s)+'</span>').join('<b>›</b>')+'</div><p>'+item.text+'</p><div class="dialog-actions">'+(index?button('guide-prev','back','Назад'):'')+next+'</div>',() => game ? game.pause() : closeModal())
  say(item.text)
}
function fullHelp() {
  const running = Boolean(game && !game.shift.ended)
  if (running) game.paused = true
  modal('full','<div class="modal-emblem">'+icon('full')+'</div><h2 id="dialog-title">На весь экран</h2><p>На iPad открой игру в Safari. Нажми «Поделиться», затем «На экран Домой». Если появится переключатель «Открывать как веб-приложение», включи его.</p>'+button('full-done','check','Готово','gold wide'),() => running ? game.resume() : closeModal())
}
async function fullscreen() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen
      await exit.call(document)
    } else {
      const enter = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
      if (!enter) { fullHelp(); return }
      await enter.call(document.documentElement)
    }
  } catch { fullHelp() }
}

document.addEventListener('click', event => {
  const target = event.target.closest('button')
  if (!target || target.disabled) return
  const action = target.dataset.action
  if (target.id === 'sound') { toggleSound(); if (!hasSound()) window.speechSynthesis?.cancel(); updateSound(); chime(); return }
  if (target.id === 'full') { fullscreen(); return }
  if (target.id === 'close') { requestClose(); return }
  if (target.id === 'pause' || target.id === 'brand') { if (game) game.pause(); else home(); return }
  if (!action) return
  if (action !== 'tool') chime()
  switch (action) {
    case 'play': case 'profiles': profiles(); break
    case 'new': profileForm(); break
    case 'edit': profileForm(target.dataset.id); break
    case 'start': start(target.dataset.id); break
    case 'avatar':
      formActor = Number(target.dataset.actor)
      document.querySelectorAll('.avatar-choice').forEach(el => el.setAttribute('aria-pressed',String(Number(el.dataset.actor) === formActor)))
      break
    case 'guide': showGuide(0); break
    case 'guide-next': showGuide(page+1); break
    case 'guide-prev': showGuide(page-1); break
    case 'guide-done': if (game) game.pause(); else closeModal(); break
    case 'full-done': if (game && !game.shift.ended) game.resume(); else closeModal(); break
    case 'greet':
      say('Привет! Пойдём помогать пациентам!')
      target.animate?.([{ transform:'translateX(-50%)' },{ transform:'translate(-50%, -8%)' },{ transform:'translateX(-50%)' }], {duration:420})
      break
    default: game?.action(action,target)
  }
})
document.addEventListener('input', e => { if (e.target.id === 'doctor-name') byId('submit-name').disabled = !e.target.value.trim() })
document.addEventListener('submit', e => {
  if (e.target.id !== 'profile-form') return
  e.preventDefault()
  const p = putProfile(byId('doctor-name').value,formActor,editId)
  if (!p) return
  if (editId) { home(); profiles() } else start(p.id)
})
byId('dialog').addEventListener('cancel', e => { e.preventDefault(); requestClose() })
document.addEventListener('visibilitychange', () => { if (document.hidden && game && !game.shift.ended) game.pause() })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && game && !byId('dialog').open) { e.preventDefault(); game.pause() }
  else if (game && !byId('dialog').open) game.keyboard(e)
})
updateSound()
home()
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'}).catch(() => {
      announceOfflineUnavailable()
    })
  })
}
function announceOfflineUnavailable() {
  byId('announcement').textContent='Для первого сохранения игры без сети открой её при подключённом интернете.'
}
