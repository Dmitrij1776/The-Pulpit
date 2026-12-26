import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

// The cache contains only this build's static files, including both Bible resources.
const output = new URL('../dist/', import.meta.url)
const files = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter(item => item.isFile() && item.name !== 'sw.js')
  .map(item => relative(fileURLToPath(output), join(item.parentPath, item.name)).split(sep).join('/'))
  .sort()
const hash = createHash('sha256')
for (const name of files) hash.update(name).update(await readFile(new URL(name, output)))
const version = hash.digest('hex').slice(0, 16)

await writeFile(new URL('sw.js', output), [
  'const files = ' + JSON.stringify(files),
  "const prefix = 'kafedra-' + self.registration.scope + '-'",
  "const current = prefix + '" + version + "'",
  await readFile(new URL('./worker.js', import.meta.url), 'utf8'),
].join('\n'))
