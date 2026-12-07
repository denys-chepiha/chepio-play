import { icon, titleArt } from '../games/hospital/src/art.js'

const hospitalArt = './games/hospital/art/'

export const games = [{
  id:'hospital', name:'Hospital', subtitle:'Маленький доктор', path:'./games/hospital/',
  description:'Надень белый халат и выйди на смену. В пятиэтажной больнице уже ждут твоей помощи.',
  details:'Встречай пациентов в приёмной и следи за лифтом на карте. Звонок подскажет, в какой палате ждут помощи. Загляни к пациенту и перетащи предмет из сумки к кружку. На пятом этаже тебя ждут дети.',
  poster:hospitalArt+'courtyard.webp', coverTitle:titleArt(), coverCharacter:hospitalArt+'doctor-rose.webp',
  facts:[['gamepad','4–5 лет'],['clock','5 минут'],['building','5 этажей']],
  guideIcons:['bell','case','heart'],
  preview:[
    {background:hospitalArt+'hall-lobby.webp',caption:'Найди палату',icon:'bell',
      animation:'<span class="demo-walk"><i></i></span>'},
    {background:hospitalArt+'ward.webp',caption:'Помоги пациенту',icon:'patch',
      animation:'<span class="demo-patient"><img src="'+hospitalArt+'patient-mint.webp" alt=""><i>'+icon('patch')+'</i></span>'},
    {background:hospitalArt+'bay.webp',caption:'Встречай скорую',icon:'ambulance',
      animation:'<img class="demo-van" src="'+hospitalArt+'ambulance-closed.webp" alt="">'}
  ]
}]
