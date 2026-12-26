self.addEventListener('install', event => {
  // Use the new assets on the next navigation without reloading open editors.
  event.waitUntil(caches.open(current).then(cache => cache.addAll(files)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== current)
      .map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const path = new URL(request.url).pathname
  const root = new URL(self.registration.scope).pathname
  const key = request.mode === 'navigate' && (path === root || path === root + 'index.html')
    ? 'index.html' : request
  event.respondWith(caches.open(current).then(async cache =>
    (await cache.match(key, { ignoreVary: true })) || fetch(request)))
})
