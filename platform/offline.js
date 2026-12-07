function waitForActivation(worker) {
  return new Promise((resolve,reject) => {
    const finish = error => {
      clearTimeout(timer)
      worker.removeEventListener('statechange',changed)
      if (error) reject(error)
      else resolve(worker)
    }
    const changed = () => {
      if (worker.state === 'activated') finish()
      if (worker.state === 'redundant') finish(new Error('Offline download was interrupted'))
    }
    const timer = setTimeout(() => finish(new Error('Offline download timed out')),90000)
    worker.addEventListener('statechange',changed)
    changed()
  })
}

export async function currentWorker(root) {
  const workers = navigator.serviceWorker
  const registration = await workers.register(new URL('sw.js',root), {scope:root.href,updateViaCache:'none'})
  if (registration.active && !registration.installing) await registration.update()
  const candidate = registration.installing || registration.waiting || registration.active
  if (!candidate) throw new Error('Offline installation is unavailable')
  const worker = await waitForActivation(candidate)
  // The original Hospital icon used a narrower registration on the same origin.
  const hospital = new URL('games/hospital/',root)
  const legacy = await workers.getRegistration(hospital)
  if (legacy?.scope === hospital.href && legacy.active?.scriptURL === new URL('sw.js',hospital).href) await legacy.unregister()
  return worker
}

export function revisionOf(worker) {
  return new Promise((resolve,reject) => {
    const channel = new MessageChannel()
    const timer = setTimeout(() => { channel.port1.close(); reject(new Error('No revision reply')) },5000)
    channel.port1.onmessage = event => {
      clearTimeout(timer)
      channel.port1.close()
      resolve(event.data)
    }
    worker.postMessage('chepio-play:revision',[channel.port2])
  })
}

export function registerOffline(base, canReload = () => true) {
  if (!import.meta.env.PROD || !window.isSecureContext || !('serviceWorker' in navigator)) return () => false
  const root = new URL(base,location.href)
  const workers = navigator.serviceWorker
  const documentRevision = document.querySelector('meta[name="chepio-release"]')?.content
  let pending = false, reloading = false, checking = null
  function refresh() {
    if (!pending || reloading || document.hidden || !canReload()) return false
    reloading = true
    location.reload()
    return true
  }
  async function compare(worker) {
    if (!worker || !documentRevision) return
    pending = await revisionOf(worker) !== documentRevision
    refresh()
  }
  const check = () => {
    if (refresh() || document.hidden || checking) return
    checking = currentWorker(root).catch(() => {
      const status = document.getElementById('announcement')
      if (!workers.controller && status) status.textContent='Для первого сохранения игр без сети открой Chepio Play при подключённом интернете.'
      return workers.controller
    }).then(compare).catch(() => {}).finally(() => { checking = null })
  }
  workers.addEventListener('controllerchange',() => { compare(workers.controller).catch(() => {}) })
  document.addEventListener('visibilitychange',check)
  window.addEventListener('online',check)
  window.addEventListener('pageshow',event => { if (event.persisted) check() })
  if (document.readyState === 'complete') check()
  else window.addEventListener('load',check,{once:true})
  return refresh
}
