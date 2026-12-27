self.addEventListener('install', event => {
  // Use the new assets on the next navigation without reloading open editors.
  // Revalidate the HTML and assets; never precache a stale HTTP-cache copy.
  const requests = files.map(file => new Request(new URL(file, self.registration.scope), { cache: 'reload' }))
  event.waitUntil(caches.open(current).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()))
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
  if (request.mode === 'navigate' && (path === root || path === root + 'index.html')) {
    // Always check the deployed app when online. The complete precached
    // build remains available offline. Do not reload an open editor.
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-store' })
        if (response.ok) return response
        const offline = await (await caches.open(current)).match('index.html', { ignoreVary: true })
        return offline || response
      } catch {
        return (await (await caches.open(current)).match('index.html', { ignoreVary: true }))
          || Response.error()
      }
    })())
    return
  }
  event.respondWith(caches.open(current).then(async cache =>
    (await cache.match(request, { ignoreVary: true })) || fetch(request)))
})
