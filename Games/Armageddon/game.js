// Styles
import './card.css'
// Consts
import cover from './art/city.webp'
import helicopter from './art/helicopter.webp'
import beach from './previews/beach.webp'
import squad from './previews/squad.webp'

export default {
  name: 'Армагеддон',
  order: 2,
  subtitle: 'Линия прибоя',
  cover,
  coverAlt: 'Два вертолёта над разрушенным проспектом. Справа горят дома и брошенная машина.',
  character: helicopter,
  description: 'Союзный флот ждёт у Меридиана. Доплыви до берега и уничтожь радиовышку, чтобы союзники смогли высадиться на остров. Играй один, на разделённом экране или с друзьями по коду.',
  facts: [
    { label: 'Отряд', value: '1–4 игрока' },
    { label: 'Миссия', value: 'Линия прибоя' }
  ],
  screenshots: [
    { src: beach, caption: 'Береговой пост', alt: 'Янтарь на берегу. У вышки за мешками и ящиками стоят часовые.' },
    { src: squad, caption: 'Две независимые камеры', alt: 'Разделённый экран. Янтарь у первого поста, Риф продвинулся вдоль берега.' }
  ]
}
