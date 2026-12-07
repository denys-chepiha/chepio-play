// Styles
import './FlightBriefing.css'
// Consts
import { portraits } from '../art.js'
import { FIGHTERS, landingClock } from '../island.js'

const transmissions = [
  [0, 'Отряд, говорит командир. Идём над открытым морем. До Меридиана сорок секунд.'],
  [6, 'Союзный флот ждёт за горизонтом. Пока на острове работает вражеская радиовышка, корабли не могут подойти к берегу.'],
  [14, 'Ваша задача — уничтожить радиовышку. Как только она замолчит, союзные войска начнут высадку.'],
  [22, 'Справа по курсу горы. За первым островом увидите лесистый берег Меридиана.'],
  [31, 'Вижу огонь на вышке. Это береговая станция. Флот остаётся на связи.'],
  [36, 'Берег прямо по курсу. Отряд, приготовиться к высадке!']
]

export default class FlightBriefing {
  constructor(panel) {
    this.panel = panel
    this.line = panel.querySelector('.flight-message')
    this.squad = panel.querySelector('.flight-squad')
    this.roster = ''
  }

  update(state) {
    const active = state?.phase === 'landing' && landingClock(state) < 0
    this.panel.hidden = !active
    if (!active) return false
    const [, message] = transmissions.findLast(([at]) => state.time >= at)
    if (this.line.textContent !== message) this.line.textContent = message
    const roster = state.players.map(p => p.fighter).join(',')
    if (roster !== this.roster) {
      this.roster = roster
      this.squad.replaceChildren(...state.players.map(({ fighter }) => {
        const face = document.createElement('figure'), image = new Image(), name = document.createElement('figcaption')
        image.src = portraits[fighter]; image.alt = ''
        name.textContent = FIGHTERS[fighter].name
        face.style.setProperty('--seat', FIGHTERS[fighter].color)
        face.append(image, name)
        return face
      }))
    }
    return true
  }
}
