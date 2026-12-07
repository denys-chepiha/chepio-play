// Components
import { icon } from './art.js'
import { announce, byId, button, chime, clockText, closeModal, escapeText, modal, say } from './ui.js'
// Domain
import Shift, { SHIFT_SECONDS } from './Shift.js'
import { actors, actorImage, cases, floors, roomNumber, tools } from './catalog.js'
// Services
import { finishProfile } from './profiles.js'

const hallX = [9, 91]
const bedX = [21, 79]
const doctorFace = actor => './art/' + actors[actor] + '-face.webp'
const caseFor = p => cases[p.condition]
const byAction = (action, label, content, cls, data = '') => '<button class="'+cls+'" data-action="'+action+'" aria-label="'+escapeText(label)+'" '+data+'>'+content+'</button>'
const at = (x, extra = '') => 'style="--x:'+x+'%;'+extra+'"'

function gurney(actor) {
  return '<span class="gurney"><img class="gurney-patient" src="'+actorImage(actor)+'" alt=""><i class="quilt"></i><i class="rail"></i><i class="wheel w1"></i><i class="wheel w2"></i></span>'
}

export default class HospitalGame {
  constructor(profile, routes) {
    this.profile = profile
    this.routes = routes
    this.shift = new Shift()
    this.bay = false
    this.paused = false
    this.closed = false
    this.motion = null
    this.selected = null
    this.route = null
    this.tip = null
    this.lastUi = -1
    this.landmarksKey = ''
    this.raf = 0
    this.frame = this.frame.bind(this)
  }

  start() {
    byId('shell').className = 'play-shell'
    byId('pause').hidden = false
    byId('top-hud').innerHTML = '<div class="shift-clock"><span id="weather"></span><strong id="hour"></strong><span class="day-track"><i></i><b id="day-sun"></b></span></div><div class="score-pill">'+icon('star')+'<strong id="score">0</strong></div>'
    this.drawScene()
    this.hint('bell','Нажми на звонок у палаты',8)
    say('Посмотри, у какой двери звенит колокольчик!')
    this.lastFrame = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  destroy() {
    this.closed = true
    cancelAnimationFrame(this.raf)
    window.speechSynthesis?.cancel()
  }

  frame(now) {
    if (this.closed) return
    const dt = Math.min(.25, Math.max(0, (now-this.lastFrame)/1000))
    this.lastFrame = now
    if (!this.paused && !this.shift.ended) {
      this.shift.tick(dt)
      this.updateMotion(dt)
      this.processEvents()
      if (this.shift.ended) { this.endShift(); return }
      this.refresh()
    }
    this.raf = requestAnimationFrame(this.frame)
  }

  drawScene() {
    const s = this.shift
    const scene = this.bay ? 'bay' : s.room === null ? 'hall' : 'ward'
    const loc = this.bay ? 'Площадка скорой' : s.room === null ? floors[s.floor].name : 'Палата '+roomNumber(s.floor,s.room)+' · '+floors[s.floor].wing[s.room]
    byId('stage').innerHTML = '<section class="scene-frame game-world '+scene+'" id="world" style="--floor-color:'+floors[s.floor].color+'" aria-label="'+loc+'">'+
      '<div class="scene-art"></div><div class="floor-trim"></div>'+(!this.bay?'<span class="unit-emblem">'+icon(floors[s.floor].icon)+'</span>':'')+'<span id="sky-sun">'+icon('sun')+'</span>'+
      (scene==='hall'?'<svg class="wall-clock" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#fff2cf"/>'+Array.from({length:12},(_,i)=>'<path d="M50 10v5" stroke="#526955" stroke-width="3" transform="rotate('+i*30+' 50 50)"/>').join('')+'<path id="hour-hand" d="M50 52V29" stroke="#36564b" stroke-width="5"/><path id="minute-hand" d="M50 53V17" stroke="#36564b" stroke-width="3"/><circle cx="50" cy="50" r="3" fill="#d28057"/></svg>':'')+
      '<div class="day-tint" id="day-tint"></div><div class="window-weather" id="window-weather"></div>'+
      '<div class="location-sign">'+icon(this.bay?'ambulance':s.room===null?floors[s.floor].icon:'bed')+'<span><small>Этаж '+(s.floor+1)+' / 5</small><strong>'+loc+'</strong></span></div>'+
      (s.room!==null || this.bay ? byAction('return','В коридор',icon('back')+'<span>В коридор</span>','scene-back') : '')+
      '<div class="floor-walk" id="walk-area" aria-hidden="true"></div><div id="landmarks"></div>'+
      '<div class="walking-doctor" id="walker" style="left:'+s.x+'%"><span class="shadow"></span><img src="'+actorImage(this.profile.actor)+'" alt="Доктор"></div>'+
      '<div id="transport-art"></div><div id="travel-art"></div><div id="scene-tip"></div></section>'
    byId('walk-area').addEventListener('pointerdown', e => {
      const bounds = byId('world').getBoundingClientRect()
      this.walkTo(Math.max(5,Math.min(95,100*(e.clientX-bounds.left)/bounds.width)))
    })
    byId('footer').innerHTML = '<div class="live-footer"><div class="live-profile"><span class="profile-face"><img src="'+doctorFace(this.profile.actor)+'" alt=""></span><span class="foot-copy"><small>Доктор</small><strong>'+escapeText(this.profile.name)+'</strong></span></div>'+
      '<button class="hud-button" data-action="map">'+icon('bell')+'<span>Вызовы</span><b id="call-count"></b></button>'+
      (s.floor===0&&!this.bay ? '<button class="hud-button bay-link" data-action="bay">'+icon('ambulance')+'<span>Приёмная</span></button>' : '')+
      '<div class="helped-counter">'+icon('heart')+'<span>Помогли</span><b>'+s.helped+'</b></div></div>'
    this.landmarksKey = ''
    this.transportKey = ''
    this.lastUi = -1
    this.refresh()
  }

  drawLandmarks() {
    const s = this.shift
    if (this.bay) return ''
    if (s.room !== null) {
      return s.roomBeds(s.floor,s.room).map((p,i) => {
        if (!p) return ''
        const info = caseFor(p)
        const bubble = '<span class="request-bubble">'+icon(info.symptom)+'</span>'
        return byAction('patient',info.name,bubble+'<span class="sitting"><img src="'+actorImage(p.actor)+'" alt=""></span><span class="bed-quilt"></span><span class="patience"><i id="time-'+p.id+'"></i></span>','patient-bed',at(bedX[i])+' data-id="'+p.id+'"')
      }).join('')
    }
    const door = i => {
      const num = roomNumber(s.floor,i), patients = s.roomBeds(s.floor,i).filter(Boolean)
      const lit = patients.length > 0
      return byAction('room','Палата '+num+(lit?', ждут помощи':''),'<span class="hotspot-tag">'+icon('bed')+num+'</span>'+(lit?'<span class="call-bubble">'+icon('bell')+'</span>':''),'hotspot room-door '+(lit?'calling ':'')+(this.route?.floor===s.floor && this.route.room===i?'routed':''),at(hallX[i])+' data-room="'+i+'"')
    }
    return door(0)+byAction('lift',s.busy?'Лифт занят':'Лифт','<span class="hotspot-tag">'+icon(s.busy?'clock':'lift')+'Лифт</span>','hotspot lift-door '+(s.busy?'busy':''),at(27))+
      byAction('desk','Дежурная медсестра','<span class="hotspot-tag">'+icon('bell')+'Пост</span>','hotspot desk',at(51))+
      byAction('stairs','Дверь лестницы','<span class="hotspot-tag">'+icon('stairs')+'Лестница</span>','hotspot stairs-door',at(72))+door(1)
  }

  refresh() {
    const s = this.shift
    const uiTick = Math.floor(s.elapsed * 8)
    if (uiTick === this.lastUi) return
    this.lastUi = uiTick
    const waiting = s.waiting()
    const key = [s.floor,s.room,this.bay,s.busy,this.route?.id,waiting.map(p=>p.id).join('-')].join('/')
    if (key !== this.landmarksKey) {
      this.landmarksKey = key
      byId('landmarks').innerHTML = this.drawLandmarks()
      byId('call-count').textContent = waiting.length
      document.querySelector('.helped-counter b').textContent = s.helped
      if (byId('dialog').open && byId('dialog').dataset.kind === 'lift') this.floorPanel('lift',true)
      if (byId('dialog').open && byId('dialog').dataset.kind === 'map') this.map(true)
    }
    byId('hour').textContent = clockText(s.minutes)
    byId('score').textContent = s.score
    const phase = s.elapsed / SHIFT_SECONDS
    const rainy = phase >= .38 && phase < .51, cloudy = phase >= .29 && phase < .58
    const sunset = Math.max(0,(phase-.64)/.36)
    const weather = rainy?'rain':cloudy?'cloud':'sun'
    if (byId('weather').dataset.type !== weather) { byId('weather').dataset.type = weather; byId('weather').innerHTML = icon(weather) }
    byId('day-sun').style.left = (phase*100)+'%'
    byId('day-sun').style.top = (55 - Math.sin(Math.PI*phase)*29)+'%'
    const sun=byId('sky-sun')
    const ward=s.room!==null
    sun.style.left=(this.bay?82+phase*12:ward?39+phase*19:5+phase*87)+'%'
    sun.style.top=((this.bay?7:ward?18:12)-Math.sin(Math.PI*phase)*(ward?12:7))+'%'
    sun.style.opacity=cloudy?'.18':'.9'
    byId('hour-hand')?.setAttribute('transform','rotate('+(s.minutes*.5)+' 50 50)')
    byId('minute-hand')?.setAttribute('transform','rotate('+(s.minutes*6)+' 50 50)')
    byId('day-tint').style.background = sunset ? 'rgba(177,87,91,'+(sunset*.36)+')' : cloudy ? 'rgba(78,128,150,.13)' : 'transparent'
    byId('window-weather').classList.toggle('rainy',rainy)
    for (const p of waiting) {
      const bar = byId('time-'+p.id)
      const ratio = Math.max(0,(p.due-s.elapsed)/p.patience)
      if (bar) { bar.style.transform = 'scaleX('+ratio+')'; bar.classList.toggle('soon',ratio<.25) }
      if (p.id === this.selected && byId('care-time')) byId('care-time').style.transform='scaleX('+ratio+')'
    }
    if (this.tip && this.tip.end <= s.elapsed) { this.tip = null; byId('scene-tip').innerHTML = '' }
    if (this.thanksUntil && this.thanksUntil <= s.elapsed) { this.thanksUntil = 0; if (byId('dialog').dataset.kind==='thanks') closeModal() }
    this.drawTravel()
    this.drawTransport()
  }

  walkTo(x, action) {
    if (this.paused || this.shift.journey || this.shift.service || this.shift.ended) return
    const from = this.shift.x
    this.motion = { from, to:x, elapsed:0, duration:Math.max(.15,Math.abs(x-from)/34), action }
    const w=byId('walker')
    w.classList.add('walking')
    w.classList.toggle('facing-left',x<from)
    if (this.tip) { this.tip=null; byId('scene-tip').innerHTML='' }
  }
  updateMotion(dt) {
    if (!this.motion) return
    const m=this.motion
    m.elapsed += dt
    const part=Math.min(1,m.elapsed/m.duration)
    this.shift.x=m.from+(m.to-m.from)*part
    byId('walker').style.left=this.shift.x+'%'
    if (part<1) return
    this.motion=null
    byId('walker').classList.remove('walking')
    m.action?.()
  }
  hint(symbol,text,duration=4) {
    this.tip={end:this.shift.elapsed+duration}
    byId('scene-tip').innerHTML='<div class="scene-hint">'+icon(symbol)+'<span>'+text+'</span></div>'
    announce(text)
  }

  enterRoom(room) {
    this.shift.room=room
    this.shift.x=50
    if (this.route?.floor===this.shift.floor && this.route.room===room) this.route=null
    this.drawScene()
    this.hint(this.shift.roomBeds(this.shift.floor,room).some(Boolean)?'hand':'bed',this.shift.roomBeds(this.shift.floor,room).some(Boolean)?'Коснись пациента':'В этой палате пока тихо')
  }
  returnHall() {
    const oldRoom=this.shift.room
    this.shift.room=null
    this.shift.x=this.bay?51:hallX[oldRoom]??50
    this.bay=false
    this.drawScene()
  }

  floorPanel(mode, update=false) {
    const s=this.shift, lift=mode==='lift'
    if (!update && (s.journey || s.ended)) return
    const rows = floors.map((f,i)=>{
      if (!lift && Math.abs(i-s.floor)!==1) return ''
      const count=s.waiting(i).length, same=i===s.floor
      const symbol=lift?f.icon:(i>s.floor?'up':'down')
      return '<button class="floor-row" data-action="go-floor" data-mode="'+mode+'" data-floor="'+i+'" '+(same || (lift&&s.busy)?'disabled':'')+'><span class="floor-number" style="background:'+f.color+'">'+(i+1)+'</span>'+icon(symbol)+'<strong>'+f.name+'</strong>'+(count?'<span class="floor-calls">'+icon('bell')+count+'</span>':'')+'</button>'
    }).reverse().join('')
    const title=lift?(s.busy?'Лифт занят':'На какой этаж?'):'По лестнице'
    const body='<div class="modal-emblem">'+icon(lift?(s.busy?'ambulance':'lift'):'stairs')+'</div><h2 id="dialog-title">'+title+'</h2>'+
      (lift&&s.busy?'<p>Сейчас везут пациента. Можно пойти по лестнице.</p>':'')+'<div class="floor-list">'+rows+'</div>'+
      (lift&&s.busy?button('use-stairs','stairs','Пойти к лестнице','gold wide'):'')
    modal(mode,body,closeModal)
  }
  drawTravel() {
    const j=this.shift.journey, el=byId('travel-art')
    if (!j) { if (el.hasChildNodes()) el.innerHTML=''; return }
    if (!el.hasChildNodes()) el.innerHTML='<div class="journey"><div class="journey-card">'+icon(j.mode==='lift'?'lift':'stairs')+'<strong>Этаж '+(j.target+1)+'</strong><span class="progress"><i></i></span></div></div>'
    el.querySelector('i').style.transform='scaleX('+(1-Math.max(j.left,0)/j.duration)+')'
  }

  map(update=false) {
    const s=this.shift
    const rows=floors.map((f,i)=>{
      const people=s.waiting(i).sort((a,b)=>a.due-b.due)
      return '<button class="floor-row" data-action="route" data-floor="'+i+'" '+(!people.length?'disabled':'')+'><span class="floor-number" style="background:'+f.color+'">'+(i+1)+'</span>'+icon(f.icon)+'<strong>'+f.name+'</strong><span class="floor-calls">'+icon(people.length?'bell':'bed')+people.length+'</span></button>'
    }).reverse().join('')
    modal('map','<div class="nurse-bust"><img src="'+actorImage(2)+'" alt=""></div><h2 id="dialog-title">Вызовы по этажам</h2><div class="floor-list">'+rows+'</div>',closeModal)
    if (!update) say('Колокольчики показывают, где нужна помощь.')
  }
  guideRoute(floor) {
    const p=this.shift.waiting(floor).sort((a,b)=>a.due-b.due)[0]
    closeModal()
    if (!p) return
    this.route=p
    if (this.bay || this.shift.room!==null) this.returnHall()
    this.lastUi=-1
    this.refresh()
    const message=floor===this.shift.floor?'Палата '+roomNumber(floor,p.room):'На '+(floor+1)+' этаж'
    this.hint(floor===this.shift.floor?'bell':this.shift.busy?'stairs':'lift',message,9)
    say(message)
  }

  care(id, speak=true) {
    const p=this.shift.beds.find(p=>p?.id===id)
    if (!p) { this.hint('ambulance','Пациента уже встретила другая бригада'); return }
    this.selected=id
    const c=caseFor(p), correct=c.steps[p.step]
    const options=Object.keys(tools).filter(k=>k!==correct)
    const one=(id*3+p.step+2)%options.length, two=(one+4)%options.length
    const tray=[options[one],options[two]]
    tray.splice((id+p.step+1)%3,0,correct)
    const choices=tray.map(t=>byAction('tool',tools[t],'<span>'+icon(t)+'</span><small>'+tools[t]+'</small>','tool-tile','data-tool="'+t+'"')).join('')
    modal('care','<div class="care-heading"><span class="care-tab">'+icon('bed')+' '+roomNumber(p.floor,p.room)+'</span><h2 id="dialog-title">'+c.name+'</h2></div>'+
      '<div class="care-layout"><div class="exam-patient"><div class="exam-person"><img src="'+actorImage(p.actor)+'" alt="Пациент"><span class="body-spot" style="left:'+c.spot[0]+'%;top:'+c.spot[1]+'%"></span><span id="applied-tool" style="left:'+c.spot[0]+'%;top:'+c.spot[1]+'%"></span></div></div>'+
      '<div class="care-request"><div class="need-bubble">'+icon(c.symptom)+'<b>›</b>'+icon(correct)+'</div><p>'+tools[correct]+'</p><button class="square" data-action="listen" aria-label="Послушать подсказку">'+icon('sound')+'</button></div></div>'+
      '<div class="care-timer">'+icon('clock')+'<span class="progress"><i id="care-time"></i></span></div><div class="tool-tray">'+choices+'</div>',()=>{this.selected=null;closeModal()})
    if (speak) say((p.step?'':c.wish+' ')+tools[correct]+'.')
    if (this.shift.service) this.applyVisual(this.shift.service.tool)
  }
  applyVisual(tool) {
    const art=byId('applied-tool')
    if (art) { art.innerHTML=icon(tool); art.classList.add('applying') }
    document.querySelectorAll('.tool-tile').forEach(el=>{el.disabled=true;el.classList.toggle('correct',el.dataset.tool===tool)})
  }
  useTool(target) {
    const result=this.shift.treat(this.selected,target.dataset.tool)
    if (result==='retry') {
      chime('retry')
      const p=this.shift.beds.find(p=>p?.id===this.selected)
      if (!p) return
      const needed=caseFor(p).steps[p.step]
      target.animate?.([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:240})
      document.querySelector('[data-tool="'+needed+'"]')?.classList.add('hint-tool')
      say('Попробуй вот этот предмет. '+tools[needed]+'.')
    } else if (result==='applied') { chime(); this.applyVisual(target.dataset.tool) }
  }

  processEvents() {
    const s=this.shift
    for (const event of s.events.splice(0)) {
      if (event.type==='arrived') {
        this.drawScene()
        this.hint('building','Этаж '+(s.floor+1)+' · '+floors[s.floor].name)
      } else if (event.type==='expired') {
        if (this.route?.id===event.patient.id) this.route=null
        if (this.selected===event.patient.id) { this.selected=null; closeModal(); this.hint('ambulance','Пациента встретит другая бригада',6) }
      } else if (event.type==='nextStep' && this.selected===event.patient.id) this.care(event.patient.id)
      else if (event.type==='helped') {
        this.lastUi=-1
        byId('score').textContent=s.score
        if (this.route?.id===event.patient.id) this.route=null
        chime('success')
        if (this.selected===event.patient.id) {
          this.selected=null
          modal('thanks','<div class="thanks-person"><img src="'+actorImage(event.patient.actor)+'" alt="">'+icon('heart')+'</div><h2 id="dialog-title">Спасибо, доктор!</h2><div class="prize">'+icon('star')+' +10</div>'+button('done-care','check','Дальше','gold wide'),closeModal)
          this.thanksUntil=s.elapsed+3
        } else this.hint('star','Спасибо, доктор! +10')
      }
    }
  }

  drawTransport() {
    const t=this.shift.transport, el=byId('transport-art')
    if (!t) { if(el.hasChildNodes())el.innerHTML=''; this.transportKey=''; return }
    const transfer=t.kind==='transfer', age=t.age
    const origin=transfer?t.patient.floor:3
    const pickup=age<3.6 && !this.bay && this.shift.floor===origin
    const lobby=transfer && age>=6 && age<10 && this.shift.floor===0 && this.shift.room===null
    const car=transfer && age>=6
    const key=[t.kind,t.patient?.id,pickup,lobby,car,this.bay].join('-')
    if (this.transportKey!==key) {
      this.transportKey=key
      const actor=t.patient?.actor??5
      el.innerHTML=(pickup||lobby?'<div class="moving-gurney">'+gurney(actor)+'</div>':'')+
        (this.bay&&car?'<div class="bay-ambulance">'+icon('ambulance')+'</div>':'')+
        '<div class="transport-status">'+(car?'<div class="transfer-film"><span class="film-cart">'+gurney(actor)+'</span><span class="film-car">'+icon('ambulance')+'</span></div>':icon(transfer?'ambulance':'lift'))+'<strong>'+(car?'Приёмная':transfer?'Перевод пациента':'На операцию')+'</strong></div>'
    }
    const cart=el.querySelector('.moving-gurney')
    if (cart) {
      const start=this.bay?16:(pickup?(this.shift.room===null?hallX[t.patient?.room??0]:bedX[t.patient?.bed??0]):27)
      const end=this.bay?59:pickup?27:90
      const fraction=pickup?age/3.6:Math.min(1,Math.max(0,(age-6)/4))
      cart.style.left=(start+(end-start)*fraction)+'%'
    }
    if (car) {
      const carX=age<8?110-(age-6)*25:age<10.5?60:60+(age-10.5)*22
      const filmCar=el.querySelector('.film-car'), bigCar=el.querySelector('.bay-ambulance'), filmCart=el.querySelector('.film-cart')
      if (filmCar) filmCar.style.left=carX+'%'
      if (bigCar) bigCar.style.left=carX+'%'
      if (filmCart) { filmCart.style.left=(10+Math.min(1,(age-6)/4)*46)+'%';filmCart.style.opacity=age<10?'1':'0' }
    }
  }

  pause() {
    if (this.shift.ended) return
    this.paused=true
    window.speechSynthesis?.cancel()
    modal('pause','<div class="modal-emblem">'+icon('pause')+'</div><h2 id="dialog-title">Пауза</h2><div class="pause-actions">'+button('resume','play','Продолжить','gold wide')+button('game-guide','book','Как играть','cream wide')+button('leave','home','В меню','cream wide')+'</div>',()=>this.resume())
  }
  resume() {
    closeModal()
    this.paused=false
    this.lastFrame=performance.now()
    if (this.selected!==null) this.care(this.selected,false)
  }
  endShift() {
    this.paused=true
    finishProfile(this.profile.id,this.shift.score)
    chime('success')
    byId('hour').textContent='18:00'
    byId('pause').hidden=true
    modal('summary','<div class="modal-emblem award">'+icon('medal')+'</div><h2 id="dialog-title">Смена окончена!</h2><p>Спасибо за заботу, доктор '+escapeText(this.profile.name)+'.</p><div class="result-grid">'+
      '<div>'+icon('heart')+'<b>'+this.shift.helped+'</b><small>Пациентов получили помощь</small></div><div>'+icon('star')+'<b>'+this.shift.score+'</b><small>Очки за смену</small></div><div>'+icon('ambulance')+'<b>'+this.shift.transferred+'</b><small>Приняла другая больница</small></div></div>'+
      '<div class="dialog-actions">'+button('home','home','В меню')+button('again','play','Новая смена','gold')+'</div>',null,false)
    say('Смена окончена. Спасибо за помощь, доктор!')
  }
  keyboard(e) {
    if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return
    e.preventDefault()
    this.walkTo(Math.min(95,Math.max(5,this.shift.x+(e.key==='ArrowRight'?10:-10))))
  }
  action(action,el) {
    const s=this.shift
    switch(action) {
      case 'room': { const i=Number(el.dataset.room); this.walkTo(hallX[i],()=>this.enterRoom(i)); break }
      case 'patient': {
        const id=Number(el.dataset.id), p=s.beds.find(p=>p?.id===id)
        if(p)this.walkTo(bedX[p.bed]+(p.bed?-10:10),()=>this.care(id))
        break
      }
      case 'lift': this.walkTo(27,()=>this.floorPanel('lift')); break
      case 'stairs': this.walkTo(72,()=>this.floorPanel('stairs')); break
      case 'use-stairs': closeModal(); this.walkTo(72,()=>this.floorPanel('stairs')); break
      case 'desk': this.walkTo(51,()=>this.map()); break
      case 'map': if(!s.journey && !s.service){this.motion=null;byId('walker').classList.remove('walking');this.map()} break
      case 'route': this.guideRoute(Number(el.dataset.floor)); break
      case 'go-floor':
        if(s.travel(Number(el.dataset.floor),el.dataset.mode)){closeModal();this.drawTravel()} else this.floorPanel(el.dataset.mode)
        break
      case 'return': this.walkTo(49,()=>this.returnHall()); break
      case 'bay': if(s.floor===0)this.walkTo(50,()=>{this.bay=true;s.room=null;s.x=28;this.drawScene()}); break
      case 'listen': {const p=s.beds.find(p=>p?.id===this.selected); if(p)say(caseFor(p).wish+' '+tools[caseFor(p).steps[p.step]]);break}
      case 'tool': this.useTool(el); break
      case 'done-care': this.thanksUntil=0;closeModal();break
      case 'resume': this.resume();break
      case 'game-guide': this.routes.guide();break
      case 'leave':
        modal('leave','<div class="modal-emblem">'+icon('home')+'</div><h2 id="dialog-title">Выйти из смены?</h2><p>В следующий раз смена начнётся в 08:00.</p><div class="dialog-actions">'+button('home','home','В меню')+button('resume','play','Продолжить','gold')+'</div>',()=>this.pause())
        break
      case 'home': this.routes.home();break
      case 'again': this.routes.replay();break
    }
  }
}
