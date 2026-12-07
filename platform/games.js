import { icon, titleArt } from '../games/hospital/src/art.js'

const hospitalArt = './games/hospital/art/'

export const games = [{
  id:'hospital', name:'Hospital', subtitle:'Маленький доктор', path:'./games/hospital/',
  description:'Надень белый халат и выйди на смену. В пятиэтажной больнице уже ждут твоей помощи.',
  details:'Звонок над дверью подскажет, где тебя ждут. Загляни в палату, открой сумку доктора и перетащи нужный предмет на пациента. Лифт занят каталкой? На соседний этаж можно подняться по лестнице.',
  poster:hospitalArt+'courtyard.webp', coverTitle:titleArt(), coverCharacter:hospitalArt+'doctor-rose.webp',
  facts:[['gamepad','4–5 лет'],['clock','5 минут'],['building','5 этажей']],
  guideIcons:['bell','case','heart'],
  preview:[
    {background:hospitalArt+'hall-lobby.webp',caption:'Найди палату',icon:'bell',
      animation:'<span class="demo-walk"><i></i></span>'},
    {background:hospitalArt+'ward.webp',caption:'Помоги пациенту',icon:'patch',
      animation:'<span class="demo-patient"><img src="'+hospitalArt+'patient-mint.webp" alt=""><i>'+icon('patch')+'</i></span>'},
    {background:hospitalArt+'bay.webp',caption:'Встречай скорую',icon:'ambulance',
      animation:'<img class="demo-van" src="'+hospitalArt+'van-closed.webp" alt="">'}
  ]
}]
