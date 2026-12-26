import { readFile, readdir, writeFile } from 'node:fs/promises'

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8')
const notices = [
  'Кафедра · The Pulpit',
  'Права на русский перевод Библии Короля Иакова принадлежат Обществу Библейских Верующих. Лицензия исходного кода приложения не распространяется на русский текст Библии.',
  'KJV 1769. Текст KJV находится в общественном достоянии в большинстве стран. В Великобритании действуют права Короны.',
  await read('LICENSE'),
]
const modules = new Set(Object.keys(JSON.parse(await read('package.json')).dependencies))
for (const name of modules) {
  const dir = 'node_modules/' + name + '/'
  const pkg = JSON.parse(await read(dir + 'package.json'))
  for (const dep of Object.keys(pkg.dependencies ?? {})) modules.add(dep)
  const files = await readdir(new URL('../' + dir, import.meta.url))
  const license = files.find(file => /^licen[cs]e(\.txt|\.md)?$/i.test(file))
  if (!license) throw new Error('Missing license for ' + name)
  notices.push(name + ' ' + pkg.version + '\n' + await read(dir + license))
}
await writeFile(new URL('../dist/NOTICE.txt', import.meta.url), notices.join('\n\n'))
