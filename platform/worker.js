// The build inserts a revision derived from every file, including this worker.
const files = __LIBRARY_FILES__
const prefix = 'chepio-play:' + self.registration.scope + ':'
const cacheName = prefix + '__LIBRARY_REVISION__'
const assets = new Set(files.map(path => new URL(path, self.registration.scope).href))
const sessionCache = 'chepio-play-sessions:' + self.registration.scope
const sessionKey = new URL('__open_pages__', self.registration.scope).href
let sessions

function readSessions() {
  sessions ??= caches.open(sessionCache).then(async cache => {
    const saved = await cache.match(sessionKey)
    return saved ? saved.json() : { current: null, pages: {} }
  })
  return sessions
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const existingDocument = await cache.match(new URL('index.html',self.registration.scope))
    try {
      await cache.addAll([...assets].map(url => new Request(url, {cache:'reload'})))
    } catch (error) {
      if (!existingDocument) await caches.delete(cacheName)
      throw error
    }
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const packs = (await caches.keys()).filter(key => key.startsWith(prefix))
    const previous = await readSessions()
    // Older workers kept their active pack first, followed by any waiting downloads.
    const previousPack = previous.current || packs.find(key => key !== cacheName)
    const pages = {}
    if (previousPack) {
      for (const page of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
        if (!page.url.startsWith(self.registration.scope)) continue
        const owner = previous.pages[page.id] || previousPack
        if (owner !== cacheName && packs.includes(owner)) pages[page.id] = owner
      }
    }
    const next = { current: cacheName, pages }
    await (await caches.open(sessionCache)).put(sessionKey, new Response(JSON.stringify(next)))
    sessions = Promise.resolve(next)
    await self.clients.claim()
    const retired = previous.current ? [previous.current, ...Object.values(previous.pages)] : packs.slice(0,packs.indexOf(cacheName))
    const keep = new Set([cacheName, ...Object.values(pages)])
    await Promise.all([...new Set(retired)].filter(key => !keep.has(key)).map(key => caches.delete(key)))
  })())
})

async function serveCached(request, response) {
  // Static hosts can redirect explicit index.html downloads to directory URLs.
  // A navigation with manual redirect mode can only accept an unredirected response.
  if (request.mode === 'navigate' && response.redirected) {
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers: response.headers })
  }
  const range = request.headers.get('range')
  if (!range) return response
  const file = await response.blob()
  const slice = byteRange(range,file.size)
  if (!slice) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+file.size}})
  const {start,end} = slice
  return new Response(file.slice(start,end+1),{status:206,headers:{
    'Content-Type':file.type,'Content-Length':String(end-start+1),
    'Content-Range':'bytes '+start+'-'+end+'/'+file.size,'Accept-Ranges':'bytes'
  }})
}

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  const url = new URL(req.url)
  url.search = ''
  url.hash = ''
  if (req.mode === 'navigate' && url.pathname.endsWith('/')) url.pathname += 'index.html'
  const key = url.href
  const navigation = req.mode === 'navigate'
  if (navigation && !assets.has(key)) return
  event.respondWith((async () => {
    // New documents start on the complete current pack. Already running pages keep their artwork and bundles.
    const owner = !navigation && event.clientId && (await readSessions()).pages[event.clientId]
    if (owner) {
      const saved = await caches.match(key, { cacheName:owner })
      if (saved) return serveCached(req,saved)
    }
    if (assets.has(key)) {
      const saved = await caches.match(key, { cacheName })
      if (saved) return serveCached(req,saved)
    }
    return fetch(req)
  })())
})

self.addEventListener('message', event => {
  if (event.data === 'chepio-play:revision') event.ports[0]?.postMessage(cacheName.slice(prefix.length))
})
