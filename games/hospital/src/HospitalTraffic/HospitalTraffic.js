// Components
import { icon } from '../art.js'
// Domain
import { floors } from '../catalog.js'
import { between, ease, liftPosition, portion, transportPhase } from '../transport.js'
// Styles
import './HospitalTraffic.css'

const hallDoors = [9, 91]
const beds = [21, 79]
const elevator = 27
const wardExit = 96
const groundEntrance = 5

function crewMarkup() {
  return '<span class="crew-group" aria-hidden="true"><i class="orderly alongside"></i>' +
    '<img class="occupied-stretcher" alt=""><i class="orderly pushing"></i><i class="orderly guiding"></i></span>'
}

function ambulanceMarkup() {
  return '<div class="ambulance-vehicle" hidden><span class="van-shadow"></span><span class="van-body">' +
    ['closed','ajar','open'].map(state => '<img src="./art/ambulance-'+state+'.webp" alt="">').join('') +
    '</span></div>'
}

function bayMarkup() {
  return '<div class="bay-action" aria-hidden="true">' + ambulanceMarkup() +
    '<span class="bay-crew" hidden>' + crewMarkup() + '</span></div>'
}

function stairMarkup(actor) {
  const steps = Array.from({length:8}, (_, i) =>
    '<i style="left:'+(8+i*10)+'%;bottom:'+(13+i*7)+'%"></i>').join('')
  return '<div class="stair-window" hidden><div class="stair-cutaway"><div class="stair-glass"></div>' +
    '<div class="flight">'+steps+'</div><span class="stair-handrail"></span>' +
    '<span class="stair-doctor"><i style="background-image:url(./art/walk-'+(actor?'leo':'rose')+'.webp)"></i></span></div>' +
    '<strong></strong></div>'
}

function floorMap(current, actor) {
  const rows = floors.map((floor,i) => '<span class="mini-level'+(i===current?' here':'')+'" data-level="'+i+
    '" style="--unit:'+floor.color+'"><b>'+(i+1)+'</b>'+icon(floor.icon)+'<span>'+
    (floor.shortName || (i===0?'Приёмная':floor.name))+'</span></span>').reverse().join('')
  return '<button class="floor-mini" data-action="map" aria-label="Карта больницы, этаж '+(current+1)+'">'+
    '<span class="mini-levels">'+rows+'</span><span class="mini-shaft"><i class="mini-cabin"><img src="./art/doctor-'+(actor?'leo':'rose')+'-face.webp" alt=""><i></i><i></i></i></span><span class="mini-destination" hidden></span></button>'
}

function crewPose(from, to, p, depth=1, opacity=1) {
  return { x:between(from, to, ease(p)), depth, opacity, left:to < from }
}

function hallCrew(run, phase, floor) {
  const {name,progress:p} = phase
  if (phase.floor !== floor) return null
  const inbound = run.kind === 'admission'
  const unitDoor = hallDoors[run.patient.room]
  const crossesFloors = run.origin !== run.destination
  if (name === 'origin-hall') {
    return crewPose(inbound ? groundEntrance : unitDoor, crossesFloors ? elevator : inbound ? unitDoor : groundEntrance, p)
  }
  if (name === 'destination-hall') return crewPose(elevator, inbound ? unitDoor : groundEntrance, p)
  if (name !== 'board' && name !== 'unboard') return null
  const comingOut = name === 'unboard'
  const inside = ease(portion(comingOut ? 1-p : p, .22, .76))
  const left = comingOut ? (inbound ? unitDoor : groundEntrance) < elevator : (inbound ? groundEntrance : unitDoor) > elevator
  return {x:elevator, depth:1-.63*inside, opacity:1-portion(inside,.77,1), left, retreat:inside}
}

function setCrew(el, pose, patient) {
  el.hidden = !pose
  if (!pose) return
  if (el.dataset.patient !== String(patient.id)) {
    el.dataset.patient = patient.id
    el.querySelector('.occupied-stretcher').src = './art/stretcher-'+patient.actor+'.webp'
    el.querySelector('.alongside').hidden = patient.id % 2 === 0
  }
  el.style.left = pose.x+'%'
  el.style.setProperty('--depth', pose.depth)
  el.style.setProperty('--retreat', pose.retreat || 0)
  if (pose.ground !== undefined) el.style.bottom = pose.ground+'%'
  el.style.opacity = pose.opacity
  el.classList.toggle('heading-left', pose.left)
}

function animateBay(container, run, phase) {
  const car = container.querySelector('.ambulance-vehicle')
  const crew = container.querySelector('.bay-crew')
  const p = phase.progress
  const intakeExit = run.kind === 'admission' && phase.name === 'origin-hall'
  const departure = phase.name === 'depart' || intakeExit
  const arriving = phase.name === 'ambulance-in'
  const boarding = phase.name === 'load'
  const unloading = phase.name === 'unload'
  car.hidden = !(arriving || departure || boarding || unloading)
  if (car.hidden) { crew.hidden = true; return false }
  const distance = arriving ? 1-ease(p) : departure ? ease(p) : 0
  car.style.left = (64 + 59*distance)+'%'
  car.style.bottom = (7 + 25*distance*distance)+'%'
  car.style.setProperty('--van-scale', 1-.50*distance)
  car.style.setProperty('--suspension', (arriving ? Math.sin(p*Math.PI*4)*(1-p) : 0)*.7+'%')
  const doors = arriving ? portion(p,.80,1) : departure ? 1-portion(p,0,.2) : 1
  const frames = car.querySelectorAll('img')
  frames[0].style.opacity = 1-portion(doors,0,.5)
  frames[1].style.opacity = 1-Math.abs(2*doors-1)
  frames[2].style.opacity = portion(doors,.5,1)
  let pose = null
  if (boarding || unloading) {
    const loading = boarding ? p : 1-p
    const tucked = ease(portion(loading,.71,.99))
    const along = ease(loading)
    pose = { x:between(25,61,along), depth:between(.70,1,along)*(1-.33*tucked), opacity:1-tucked,
      ground:between(33,8,along)+3*tucked, left:unloading, retreat:tucked }
  }
  setCrew(crew, pose, run.patient)
  return true
}

export default class HospitalTraffic {
  constructor(world, shift, actor, scene) {
    this.world = world
    this.scene = scene
    const layer = world.querySelector('#transport-art')
    this.layer = layer
    layer.innerHTML = '<div class="hall-lift" hidden><span class="lift-wall"></span><i></i><i></i></div>'+
      '<div class="world-crew" role="img" aria-label="Санитары везут пациента на каталке" hidden>'+crewMarkup()+'</div>' +
      (scene === 'bay' ? bayMarkup() : scene === 'hall' ?
        '<aside class="ambulance-film" hidden>'+bayMarkup()+'<strong></strong></aside>' : '')
    this.crew = layer.querySelector('.world-crew')
    this.lift = layer.querySelector('.hall-lift')
    this.bay = layer.querySelector('.bay-action')
    this.film = layer.querySelector('.ambulance-film')
    const movement = world.querySelector('#travel-art')
    movement.innerHTML = floorMap(shift.floor,actor) + stairMarkup(actor)
    this.map = movement.querySelector('.floor-mini')
    this.cabin = movement.querySelector('.mini-cabin')
    this.caption = movement.querySelector('.mini-destination')
    this.stairs = movement.querySelector('.stair-window')
  }

  render(shift) {
    const run = shift.transport
    const phase = run && transportPhase(run)
    if (this.layer.dataset.phase !== (phase?.name || 'idle')) {
      this.layer.dataset.phase = phase?.name || 'idle'
      this.layer.dataset.kind = run?.kind || 'idle'
    }
    const lift = liftPosition(shift, phase)
    this.cabin.style.top = (10 + 20*(4-lift.floor))+'%'
    const currentJourney = shift.journey
    this.map.classList.toggle('travelling', Boolean(currentJourney))
    this.map.classList.toggle('riding', currentJourney?.mode==='lift')
    this.cabin.style.setProperty('--slide',lift.doors)
    const target = currentJourney?.target ?? -1
    if (this.target !== target) {
      this.target = target
      for (const row of this.map.querySelectorAll('.mini-level')) row.classList.toggle('destination', Number(row.dataset.level) === target)
      this.caption.hidden = target < 0
      if (target >= 0) this.caption.textContent = (target>shift.floor?'↑ ':'↓ ') + (floors[target].shortName || floors[target].name)
    }
    this.world.classList.toggle('doctor-in-transit', Boolean(currentJourney))
    this.map.disabled = Boolean(currentJourney)
    this.stairs.hidden = currentJourney?.mode !== 'stairs'
    if (!this.stairs.hidden) {
      const progress = 1-currentJourney.left/currentJourney.duration
      const descending = currentJourney.target < currentJourney.origin
      const position = descending ? 1-progress : progress
      const doctor = this.stairs.querySelector('.stair-doctor')
      doctor.style.left = (11+70*position)+'%'
      doctor.style.bottom = (13+49*position+Math.abs(Math.sin(position*Math.PI*7))*1.6)+'%'
      doctor.classList.toggle('descending', descending)
      this.stairs.querySelector('strong').textContent = floors[target].shortName || floors[target].name
    }
    this.lift.hidden = !(this.scene === 'hall' && Math.abs(shift.floor-lift.floor)<.015 && lift.doors>0)
    if (!this.lift.hidden) this.lift.style.setProperty('--open',lift.doors)
    let pose = null
    if (run && this.scene === 'hall') pose = hallCrew(run, phase, shift.floor)
    if (run && this.scene === 'ward' && run.patient.floor === shift.floor && run.patient.room === shift.room) {
      const bed = beds[run.patient.bed]
      if (phase.name === 'to-bed') pose = crewPose(wardExit, bed, phase.progress)
      if (phase.name === 'from-bed') pose = crewPose(bed, wardExit, phase.progress)
    }
    setCrew(this.crew, pose, run?.patient)
    if (this.bay) {
      const showing = run && animateBay(this.bay, run, phase)
      if (!run) this.bay.hidden = true
      else this.bay.hidden = !showing
      if (this.film) {
        this.film.hidden = !showing
        if (showing) {
          this.film.classList.toggle('opposite',shift.x>62)
          this.film.querySelector('strong').textContent = run.kind === 'admission' ? 'Поступление · '+floors[run.destination].wing[run.patient.room] : 'Перевод в другую больницу'
        }
      }
    }
  }
}
