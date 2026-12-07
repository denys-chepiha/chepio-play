// Retire the earlier game-scoped installation after its last open client closes.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const prefix = 'chepio-hospital:' + self.registration.scope + ':'
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix)).map(key => caches.delete(key)))
    await self.registration.unregister()
  })())
})
