import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const worker = await readFile(new URL('../scripts/worker.js', import.meta.url), 'utf8')
function setup({ offline = false, response = new Response('new build') } = {}) {
  const handlers = {}, calls = []
  const scope = 'https://pulpit.example/'
  const cached = new Response('offline build')
  const cache = {
    addAll: async requests => calls.push(['precache', requests]),
    match: async key => { calls.push(['cache', key]); return cached },
  }
  vm.runInNewContext(worker, {
    self: { registration: { scope }, addEventListener: (name, handler) => { handlers[name] = handler }, skipWaiting: async () => {} },
    caches: { open: async () => cache }, current: 'new-version', files: ['index.html', 'assets/bible.json'],
    Request, Response, URL,
    fetch: async (req, options) => {
      calls.push(['network', req, options])
      if (offline) throw Error('offline')
      return response
    },
  })
  async function navigate(path = '') {
    let result
    handlers.fetch({ request: { url: scope + path, method: 'GET', mode: 'navigate' }, respondWith: promise => { result = promise } })
    return result
  }
  return { handlers, calls, navigate, scope }
}

test('online navigation checks fresh HTML before consulting the offline cache', async () => {
  const { navigate, calls } = setup()
  assert.equal(await (await navigate('?update=1')).text(), 'new build')
  assert.equal(calls.length, 1)
  assert.equal(calls[0][0], 'network')
  assert.equal(calls[0][2].cache, 'no-store')
})

test('offline navigation and server errors still open the cached app', async () => {
  for (const options of [{ offline: true }, { response: new Response('Unavailable', { status: 503 }) }]) {
    const { navigate, calls } = setup(options)
    assert.equal(await (await navigate('index.html')).text(), 'offline build')
    assert.equal(calls[0][0], 'network')
    assert.equal(calls[1][1], 'index.html')
  }
})

test('Bible assets remain cache-first and precaching bypasses old HTTP copies', async () => {
  const { handlers, calls, scope } = setup()
  let result
  handlers.fetch({ request: { url: scope + 'assets/bible.json', method: 'GET', mode: 'cors' }, respondWith: promise => { result = promise } })
  assert.equal(await (await result).text(), 'offline build')
  assert.equal(calls[0][0], 'cache')
  let installed
  handlers.install({ waitUntil: promise => { installed = promise } })
  await installed
  assert.ok(calls[1][1].every(request => request.cache === 'reload'))
})
