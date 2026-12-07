// Services
import { currentWorker, revisionOf } from './offline.js'

const root = new URL('../',location.href)
const target = location.hash === '#hospital' ? new URL('games/hospital/',root) : root
const status = document.getElementById('status')
const actions = document.getElementById('actions')
document.getElementById('open').href = target.href

async function update() {
  actions.hidden = true
  status.textContent = 'Обновляем Chepio Play…'
  if (!('serviceWorker' in navigator) || !window.isSecureContext) { location.replace(target); return }
  try {
    const response = await fetch(new URL('release.json',root),{cache:'no-store'})
    if (!response.ok) throw new Error('Release unavailable')
    const release = await response.json()
    const worker = await currentWorker(root)
    if (await revisionOf(worker) !== release.revision) throw new Error('Release changed during download')
    location.replace(target)
  } catch {
    status.textContent = navigator.onLine ? 'Не удалось загрузить обновление' : 'Подключись к интернету для обновления'
    actions.hidden = false
  }
}
document.getElementById('retry').addEventListener('click',update)
update()
