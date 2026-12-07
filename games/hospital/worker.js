// The build inserts a revision derived from every file, including this worker.
const files = __HOSPITAL_FILES__
const prefix = 'chepio-hospital:' + self.registration.scope + ':'
const cacheName = prefix + '__HOSPITAL_REVISION__'
const indexUrl = new URL('index.html', self.registration.scope).href
const assets = new Set(files.map(path => new URL(path, self.registration.scope).href))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    try {
      await cache.addAll([...assets].map(url => new Request(url, {cache:'reload'})))
    } catch (error) {
      await caches.delete(cacheName)
      throw error
    }
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  const key = req.mode === 'navigate' ? indexUrl : new URL(req.url).href.split('?')[0]
  if (!assets.has(key)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    return await cache.match(key) || fetch(req)
  })())
})
