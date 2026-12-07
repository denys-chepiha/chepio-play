// Components
import { icon } from './art.js'
import { byId, chime, closeModal, modal, say } from './ui.js'
// Domain
import { actorImage, bodyTarget, careSite, cases, isChild, roomNumber, tools, wardScene } from './catalog.js'
import { supplyName, supplyPicture } from './supplies.js'
// Styles
import './care.css'

export default class CareVisit {
  constructor(shift, patient, onLeave) {
    this.shift=shift
    this.patient=patient
    this.onLeave=onLeave
    this.site=careSite(patient)
    this.target=bodyTarget(patient.actor,this.site)
    this.selectedTool=null
    this.drag=null
    this.abort=new AbortController()
  }
  show(speak) {
    const p=this.patient, c=cases[p.condition], needed=c.steps[p.step], site=this.target
    const tray=Object.entries(tools).map(([id,label])=>'<button class="bag-item" type="button" data-item="'+id+'" aria-label="'+label+'" title="'+label+'">'+supplyPicture(id)+'<span>'+supplyName(id)+'</span></button>').join('')
    const child=isChild(p.actor)
    const column=child?(p.actor-8)*100:(p.actor-3)*25
    const backdrop=new URL('./art/'+wardScene(p.floor,p.room)+'.webp',document.baseURI).href
    modal('care','<div class="care-panels"><section class="patient-panel"><div class="visit-heading"><span class="care-tab">'+icon('bed')+' '+roomNumber(p.floor,p.room)+'</span><h2 id="dialog-title">'+c.name+'</h2></div>'+
      '<div class="visit-stage" id="visit-stage" style="--ward-image:url('+backdrop+')"><div class="visit-person" id="visit-person"><img class="visit-actor" src="'+actorImage(p.actor)+'" alt="'+(child?'Ребёнок':'Пациент')+'"><span class="drink-actor'+(child?' child-drink':'')+'" style="--actor-col:'+column+'%"></span>'+
      '<button class="body-target" id="body-target" aria-label="'+site.label+'" style="left:'+site.x+'%;top:'+site.y+'%"></button><span id="treatment-fx" style="left:'+site.x+'%;top:'+site.y+'%"></span>'+
      '<button class="want" id="want" aria-label="Пациент просит: '+tools[needed]+'">'+supplyPicture(needed)+'</button></div></div>'+
      '<div class="visit-status"><span id="visit-prompt">'+icon('hand')+'Перетащи предмет на кружок</span><span class="visit-clock">'+icon('clock')+'<i class="progress"><i id="care-time"></i></i></span></div></section>'+
      '<aside class="bag-panel" aria-label="Сумка доктора"><button id="bag-toggle" aria-expanded="true" aria-controls="bag-drawer">'+supplyPicture('bag')+'<span>Сумка доктора</span><b aria-hidden="true">⌄</b></button>'+
      '<div id="bag-drawer" class="bag-drawer">'+tray+'</div></aside></div>',()=>{this.dispose();this.onLeave();closeModal()})
    const opt={signal:this.abort.signal}, drawer=byId('bag-drawer')
    const portrait=byId('visit-person').querySelector('.visit-actor')
    const fitPortrait=()=>byId('visit-person')?.style.setProperty('--actor-ratio',portrait.naturalWidth/portrait.naturalHeight)
    if (portrait.complete && portrait.naturalWidth) fitPortrait()
    else portrait.addEventListener('load',fitPortrait,{...opt,once:true})
    byId('bag-toggle').addEventListener('click',()=>this.toggle(),opt)
    byId('want').addEventListener('click',()=>{say(c.wish+' '+tools[needed]+'.');this.toggle(true)},opt)
    drawer.addEventListener('pointerdown',e=>this.begin(e),opt)
    drawer.addEventListener('pointermove',e=>this.move(e),opt)
    drawer.addEventListener('pointerup',e=>this.release(e),opt)
    drawer.addEventListener('pointercancel',()=>this.clearDrag(),opt)
    drawer.addEventListener('lostpointercapture',()=>this.clearDrag(),opt)
    drawer.addEventListener('click',e=>{const el=e.target.closest('[data-item]');if(el&&e.detail===0)this.select(el.dataset.item)},opt)
    byId('body-target').addEventListener('click',()=>{if(this.selectedTool)this.apply(this.selectedTool,this.site);else this.toggle(true)},opt)
    if(speak)say(c.wish+' Выбери предмет в сумке и перетащи его на кружок.')
    if(this.shift.service)this.animate(this.shift.service.tool)
  }
  toggle(force) {
    if(this.shift.service)return
    const drawer=byId('bag-drawer'),open=force??drawer.hidden
    drawer.hidden=!open
    byId('bag-toggle').setAttribute('aria-expanded',String(open))
    this.prompt(open?'Перетащи предмет на кружок':'Открой сумку доктора')
  }
  prompt(text) {const hint=byId('visit-prompt');if(hint)hint.innerHTML=icon('hand')+text}
  select(tool) {
    this.selectedTool=tool
    byId('bag-drawer').querySelectorAll('[data-item]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.item===tool)))
    byId('body-target').classList.add('aim')
    this.prompt(tools[tool]+' · '+this.target.label)
  }
  begin(e) {
    const tile=e.target.closest('[data-item]')
    if(!tile||this.shift.service||this.drag||e.button!==0)return
    e.preventDefault()
    this.select(tile.dataset.item)
    tile.setPointerCapture(e.pointerId)
    this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,tool:tile.dataset.item,ghost:null}
  }
  move(e) {
    const d=this.drag
    if(!d||d.id!==e.pointerId)return
    if(!d.ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>4){
      d.ghost=document.createElement('span');d.ghost.className='drag-item';d.ghost.innerHTML=supplyPicture(d.tool)
      byId('dialog').appendChild(d.ghost)
    }
    if(d.ghost){d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';byId('body-target').classList.toggle('over',this.hit(e.clientX,e.clientY))}
  }
  hit(x,y) {
    const b=byId('body-target').getBoundingClientRect()
    return Math.hypot(x-b.left-b.width/2,y-b.top-b.height/2)<=Math.max(28,b.width*.65)
  }
  release(e) {
    const d=this.drag
    if(!d||d.id!==e.pointerId)return
    const moved=Boolean(d.ghost)||Math.hypot(e.clientX-d.x,e.clientY-d.y)>8
    const site=moved&&this.hit(e.clientX,e.clientY)?this.site:null
    this.clearDrag()
    if(moved)this.apply(d.tool,site)
  }
  clearDrag() {this.drag?.ghost?.remove();this.drag=null;byId('body-target')?.classList.remove('over')}
  apply(tool,site) {
    const result=this.shift.treat(this.patient.id,tool,site)
    if(result==='retry'){
      chime('retry')
      this.prompt(site?'Посмотри, что в облачке':'Поднеси предмет к кружку')
      byId('want').classList.add('hint-tool')
      return
    }
    if(result==='applied'){chime();this.animate(tool)}
  }
  animate(tool) {
    const visit=byId('visit-person'),fx=byId('treatment-fx')
    if(!visit)return
    visit.dataset.treatment=tool
    byId('bag-drawer').querySelectorAll('button').forEach(el=>el.disabled=true)
    byId('bag-toggle').disabled=true
    byId('body-target').hidden=true
    byId('want').innerHTML=icon('heart')
    if(tool!=='water')fx.innerHTML='<i class="effect-item">'+supplyPicture(tool)+'</i><i class="care-accent" aria-hidden="true"></i>'
    this.prompt(tool==='water'?'Пациент пьёт воду':tool==='patch'?'Приклеиваем пластырь':'Помогаем пациенту')
  }
  dispose() {this.clearDrag();this.abort.abort()}
}
