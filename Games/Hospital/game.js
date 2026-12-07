// Consts
import cover from '/games/hospital/art/courtyard.webp?url'
import character from '/games/hospital/art/doctor-rose.webp?url'
import overview from './previews/overview.webp'
import surgery from './previews/surgery.webp'
import ward from './previews/ward.webp'
import care from './previews/care.webp'

export default {
  name: 'Hospital',
  order: 1,
  subtitle: 'Маленький доктор',
  cover,
  character,
  description: 'В больнице начинается твоя смена. Найди палату по звонку, узнай, что беспокоит пациента, и выбери из сумки то, что ему поможет.',
  facts: [
    { label: 'Возраст', value: '4–5 лет' },
    { label: 'Смена', value: '5 минут' },
    { label: 'Больница', value: '5 этажей' }
  ],
  screenshots: [
    { src: overview, caption: 'Карта больницы', alt: 'Пять этажей больницы в разрезе. Слева лестница, справа лифт для каталок.' },
    { src: surgery, caption: 'В хирургии', alt: 'Доктор в коридоре хирургии. Медсестра дежурит у поста между палатами.' },
    { src: ward, caption: 'В палате', alt: 'Доктор у двух коек. Пациент в первой палате просит пластырь.' },
    { src: care, caption: 'Сумка доктора', alt: 'У пациента ссадина на колене. Рядом открыта сумка с пластырем и другими предметами.' }
  ]
}
