// Components
import { icon } from '../games/hospital/src/art.js'
// Domain
import { games } from './games.js'
// Services
import { registerOffline } from './offline.js'
// Styles
import './library.css'

const cards=document.getElementById('cards'), dialog=document.getElementById('library-dialog')
const body=document.getElementById('library-dialog-body')
const forms={one:'игра',few:'игры',many:'игр',other:'игры'}
document.getElementById('game-count').textContent=games.length+' '+forms[new Intl.PluralRules('ru').select(games.length)]
document.getElementById('install').insertAdjacentHTML('afterbegin',icon('add'))
let installation=null, currentDemo=null, stopTimer=0, holdTimer=0, held=false, origin=null

function card(g) {
  return '<article class="library-card" data-game="'+g.id+'"><div class="poster" role="group" aria-label="Демонстрация '+g.name+'">'+
    '<div class="cover-art" style="background-image:url('+g.poster+')"></div><div class="cover-lock">'+g.coverTitle+'<span>'+g.subtitle+'</span></div><img class="cover-doctor" src="'+g.coverCharacter+'" alt="">'+
    '<div class="demo-frame" aria-hidden="true"></div><button class="demo-control" aria-pressed="false">'+icon('play')+'<span>Демо</span></button><span class="hold-tip">'+icon('hand')+'Удерживай для демо</span></div>'+
    '<div class="card-details"><div class="card-text"><div class="card-title"><h2>'+g.name+'</h2><span>'+g.subtitle+'</span></div><p>'+g.description+'</p><div class="card-facts">'+g.facts.map(([symbol,text])=>'<span>'+icon(symbol)+text+'</span>').join('')+'</div></div>'+
    '<div class="card-actions"><a class="lib-button launch" href="'+g.path+'">'+icon('play')+'Играть</a><button class="details-button">'+icon('book')+'Об игре</button></div></div></article>'
}
cards.innerHTML=games.map(card).join('')

function stopDemo() {
  clearInterval(stopTimer)
  if (!currentDemo) return
  currentDemo.card.classList.remove('previewing')
  const control=currentDemo.card.querySelector('.demo-control')
  control.setAttribute('aria-pressed','false')
  control.innerHTML=icon('play')+'<span>Демо</span>'
  currentDemo.card.querySelector('.demo-frame').replaceChildren()
  currentDemo=null
}
function startDemo(el,pinned=false) {
  if(currentDemo?.card===el) {currentDemo.pinned ||= pinned;return}
  stopDemo()
  const g=games.find(item=>item.id===el.dataset.game)
  if (!g) return
  let step=0
  currentDemo={card:el,pinned}
  el.classList.add('previewing')
  const control=el.querySelector('.demo-control')
  control.setAttribute('aria-pressed','true')
  control.innerHTML=icon('pause')+'<span>Стоп</span>'
  const render=()=>{
    const f=g.preview[step%g.preview.length], frame=el.querySelector('.demo-frame')
    frame.style.backgroundImage='url("'+f.background+'")'
    frame.innerHTML='<span class="demo-caption">'+icon(f.icon)+f.caption+'</span>'+f.animation
    step++
  }
  render();stopTimer=setInterval(render,2300)
}
function show(content) {stopDemo();body.innerHTML=content;if(!dialog.open)dialog.showModal()}
function showInfo(g) {
  show('<span class="dialog-art">'+icon(g.guideIcons[1])+'</span><h2>'+g.name+'</h2><h3>'+g.subtitle+'</h3><p>'+g.details+'</p><div class="info-pics">'+g.guideIcons.map(symbol=>icon(symbol)).join('<b>›</b>')+'</div><a class="lib-button launch" href="'+g.path+'">'+icon('play')+'Играть</a>')
}
for(const el of cards.querySelectorAll('.library-card')) {
  const poster=el.querySelector('.poster'), control=el.querySelector('.demo-control')
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse' && matchMedia('(hover:hover)').matches)startDemo(el)})
  el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!currentDemo?.pinned)stopDemo()})
  poster.addEventListener('contextmenu',e=>e.preventDefault())
  poster.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'||e.target.closest('button'))return
    origin={x:e.clientX,y:e.clientY};held=false
    poster.setPointerCapture(e.pointerId)
    holdTimer=setTimeout(()=>{held=true;startDemo(el)},430)
  })
  poster.addEventListener('pointermove',e=>{if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>14){clearTimeout(holdTimer);origin=null}})
  const release=()=>{clearTimeout(holdTimer);origin=null;if(held){held=false;stopDemo()}}
  poster.addEventListener('pointerup',release);poster.addEventListener('pointercancel',release)
  control.addEventListener('click',()=>{if(currentDemo?.card===el)stopDemo();else startDemo(el,true)})
  el.querySelector('.details-button').addEventListener('click',()=>showInfo(games.find(g=>g.id===el.dataset.game)))
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installation=e})
document.getElementById('install').addEventListener('click',async()=>{
  if(installation) {await installation.prompt();installation=null;return}
  show('<img class="install-icon" src="./icons/play-192.png" alt=""><h2>Chepio Play на экране Домой</h2><p>На iPad открой библиотеку в Safari, нажми «Поделиться» и выбери «На экран Домой». Включи «Открывать как веб-приложение», если появится этот пункт.</p><p>В других браузерах используй «Установить приложение» в меню браузера.</p>')
})
if(matchMedia('(display-mode:standalone)').matches || navigator.standalone)document.getElementById('install').hidden=true
document.getElementById('dismiss').addEventListener('click',()=>dialog.close())
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopDemo()})
registerOffline('./')
