// Components
import GameCard from './GameCard/GameCard.js'
// Domain
import { games } from './games.js'
// Services
import { registerOffline } from './offline.js'
// Styles
import './library.css'

const cards = document.getElementById('cards')
const forms = { one: 'игра', few: 'игры', many: 'игр', other: 'игры' }
document.getElementById('game-count').textContent = games.length + ' ' + forms[new Intl.PluralRules('ru').select(games.length)]
cards.append(...games.map(GameCard))
if (!games.length) cards.textContent = 'В библиотеке пока нет игр.'

const install = document.getElementById('install')
const dialog = document.getElementById('library-dialog')
let installation
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  installation = event
})
install.addEventListener('click', () => {
  if (installation) {
    const prompt = installation
    installation = null
    prompt.prompt().catch(() => dialog.showModal())
  } else {
    dialog.showModal()
  }
})
if (matchMedia('(display-mode:standalone)').matches || navigator.standalone) install.hidden = true
window.addEventListener('appinstalled', () => { install.hidden = true })
document.getElementById('dismiss').addEventListener('click', () => dialog.close())
registerOffline('./')
