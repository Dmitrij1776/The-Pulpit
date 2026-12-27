import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { decodeBkiBytes } from '../src/bki.mjs'
import { decodeKjv } from '../src/kjv.mjs'
import { createParallelBible } from '../src/parallel.mjs'
import { createScripture } from '../src/references.ts'
import { insertPassage, newEntry, newText, readBackup, serialize, resolvePreferences, bulletEdits, bulletPrefix, normalizeEntryCitations } from '../src/library.ts'

const bytes = await readFile(new URL('../data/bki-2025.pulpit', import.meta.url))
const ru = await decodeBkiBytes(bytes)
const en = decodeKjv(JSON.parse(await readFile(new URL('../data/kjv-1769.json', import.meta.url))))
const bible = createScripture(createParallelBible(ru, en))

test('recognizes Russian, English, ordinal numbers and alternate punctuation', () => {
  for (const sample of ['1 Кор 1:1', '1 Коринф 1:1', '1Кор 1:1', '1 Коринфнам 1:1',
    '1 Cor 1:1', '1Кор.1:1', '1-е Коринфянам 1:1', '1 Corinthians 1:1',
    'Первое послание к Коринфянам 1:1', 'I Cor. 1:1', '1st Corinthians 1:1',
    '1 кор 1 1', '1КОР1.1', ' 1 Кор.  1, 1 ', '(1 Кор 1:1)']) {
    assert.deepEqual(bible.identify(sample)?.ref, { book: '1Cor', chapter: 1, first: 1, last: 1 }, sample)
  }
  for (const sample of ['John 3:16–18', 'Ин 3:16-18', 'От Иоанна 3:16 — 18', 'Иоан.3,16-18']) {
    const { ref, valid } = bible.identify(sample)
    assert.ok(valid)
    assert.equal(bible.verses(ref).length, 3)
    assert.equal(bible.label(ref, 'ru'), 'Иоанн 3:16–18')
    assert.equal(bible.label(ref, 'en'), 'John 3:16–18')
  }
})

test('canonical long and short names and OSIS codes work for every book in both resources', () => {
  for (const { osis, names } of [...ru.books, ...en.books]) {
    for (const name of [osis, names.display, names.short]) {
      assert.equal(bible.identify(name + ' 1:1')?.ref.book, osis, name)
    }
  }
})

test('invalid verses, reversed ranges and regular prose do not become quotations', () => {
  for (const line of ['Ин 3:99', 'Мф 5:48-49', 'Luke 5:3–1', '1Cor 0:1', 'Пс 151:1',
    'Завтра в 10:30', 'Спеть гимн 123', '1 Кор 1:1 и далее', '4 Ин 1:1']) {
    assert.ok(!bible.identify(line)?.valid, line)
  }
})

test('insertion preserves surrounding prose and creates a following input', () => {
  const line = 'Вступление. 1 Кор 1:1'
  const { start, ref } = bible.identify(line)
  const blocks = insertPassage(newText(line + '\nЗаключение'), start, line.length, ref)
  assert.deepEqual(blocks.map(b => b.type), ['text','verse','text'])
  assert.equal(blocks[0].text, 'Вступление.')
  assert.equal(blocks[2].text, 'Заключение')
  assert.equal(insertPassage(newText('1 Кор 1:1'), 0, 9, ref)[1].text, '')
})

test('backup uses coordinates, merges without overwriting and rejects any invalid entry', () => {
  const item = newEntry('note')
  item.updated = Date.now()
  item.blocks = insertPassage(newText('Ин 3:16'), 0, 7, bible.parse('Ин 3:16'))
  const file = serialize([item])
  assert.doesNotMatch(file, /возлюбил/)
  const [copy] = readBackup(file, [], bible)
  assert.notEqual(copy.id, item.id)
  assert.deepEqual(copy.blocks[0].ref, item.blocks[0].ref)
  assert.deepEqual(readBackup(file, [copy], bible), [])
  assert.equal(readBackup(file, [{ ...item, title: 'Изменённая версия' }], bible).length, 1)
  copy.blocks[0].ref.first = -1
  assert.throws(() => readBackup(serialize([item, copy]), [], bible))
  assert.throws(() => readBackup('{}', [], bible))
})

test('block styles and overlapping marks survive splitting, backups and deduplication', () => {
  const block = { ...newText('До\nИн 3:16\nПосле'), ink: 'blue', background: 'green', scale: 120 }
  block.runs = [{ from: 0, to: block.text.length, mask: 13 }]
  const [before, verse, after] = insertPassage(block, 3, block.text.lastIndexOf('\n'), bible.parse('Ин 3:16'))
  assert.deepEqual(before.runs, [{ from: 0, to: 2, mask: 13 }])
  assert.deepEqual(after.runs, [{ from: 0, to: 5, mask: 13 }])
  assert.equal(after.scale, 120)
  verse.emphasis = { ru: [{ from: 8, to: 16, mask: 3 }] }
  verse.background = 'violet'
  const entry = { ...newEntry('sermon'), updated: Date.now(), blocks: [before, verse, after] }
  const file = serialize([entry])
  assert.doesNotMatch(file, /возлюбил/)
  const [copy] = readBackup(file, [], bible)
  assert.deepEqual(copy.blocks[0].runs, before.runs)
  assert.equal(copy.blocks[1].background, 'violet')
  assert.deepEqual(copy.blocks[1].emphasis.ru, verse.emphasis.ru)
  assert.deepEqual(readBackup(file, [copy], bible), [])
  copy.blocks[0].ink = 'red'
  assert.equal(readBackup(file, [copy], bible).length, 1)
  for (const bad of [{scale: 400}, {ink: 'invalid'}, {runs: [{from: 0, to: 10, mask: 2}]}]) {
    const invalid = { ...entry, blocks: [{...before, ...bad}] }
    assert.throws(() => readBackup(serialize([invalid]), [], bible))
  }
})

test('initial theme follows device preference and saved choices take precedence', () => {
  assert.deepEqual(resolvePreferences(null, true), { theme: 'dark', fontSize: 20, translation: 'ru' })
  assert.deepEqual(resolvePreferences(null, false), { theme: 'light', fontSize: 20, translation: 'ru' })
  for (const [theme, dark] of [['light', true], ['dark', false], ['sepia', true]]) {
    const saved = { theme, fontSize: 24, translation: 'both' }
    assert.deepEqual(resolvePreferences(saved, dark), saved)
  }
  assert.equal(resolvePreferences({ theme: 'invalid' }, true).theme, 'dark')
})

test('dash followed by space becomes a bullet only on an edited line', () => {
  function transform(before, after) {
    for (const { from, to, value } of bulletEdits(before, after)) {
      after = after.slice(0, from) + value + after.slice(to)
    }
    return after
  }
  assert.equal(transform('-', '- '), bulletPrefix)
  assert.equal(transform('Начало\n-', 'Начало\n- '), 'Начало\n' + bulletPrefix)
  assert.equal(transform('', '- Первый\n- Второй'), bulletPrefix + 'Первый\n' + bulletPrefix + 'Второй')
  assert.equal(transform('', '-12, слово-дефис; строка - внутри'), '-12, слово-дефис; строка - внутри')
  assert.equal(transform('- Старый\nтекст', '- Старый\nтексты'), '- Старый\nтексты')
  assert.equal(transform('• Уже', '• Уже'), '• Уже')
})

test('inline reference detection preserves prose and supports brackets and ranges', () => {
  const expected = { book: '2Cor', chapter: 1, first: 1, last: 1 }
  for (const address of ['2 Кор 1:1', '(2 Коринфянам 1:1)', '(2 Кор 1:1', '[2 Кор 1:1]', '2 Cor 1:1']) {
    const line = 'Начало текста ' + address
    const result = bible.identifyInline(line)
    assert.deepEqual(result?.ref, expected, address)
    assert.equal(result.start, 'Начало текста '.length)
    assert.equal(result.valid, true)
  }
  assert.equal(bible.identifyInline('Ин 3:16–18').ref.last, 18)
  for (const text of ['В 10:30', 'Ин 3:999', 'Ин 3:18–16', '1 Кор 1:1 и далее']) {
    assert.ok(!bible.identifyInline(text)?.valid, text)
  }
})

test('inline citation coordinates survive backups, deduplication and splitting', () => {
  const ref = bible.parse('2 Кор 1:1')
  const label = bible.label(ref)
  const text = 'До ' + label + ' после\nИн 3:16\n' + label
  const first = text.indexOf(label), second = text.lastIndexOf(label)
  const block = { ...newText(text), citations: [{ from: first, to: first + label.length, ref }, { from: second, to: second + label.length, ref }] }
  const entry = { ...newEntry('note'), updated: Date.now(), blocks: [block] }
  const [copy] = readBackup(serialize([entry]), [], bible)
  assert.deepEqual(copy.blocks[0].citations, block.citations)
  assert.deepEqual(readBackup(serialize([entry]), [copy], bible), [])
  const split = insertPassage(block, text.indexOf('Ин 3:16'), text.indexOf('Ин 3:16') + 7, bible.parse('Ин 3:16'))
  assert.deepEqual(split[0].citations, [block.citations[0]])
  assert.deepEqual(split[2].citations, [{ from: 0, to: label.length, ref }])
  const damaged = { ...entry, blocks: [{ ...block, citations: [{ from: first, to: first + label.length, ref: bible.parse('Ин 3:16') }] }] }
  assert.throws(() => readBackup(serialize([damaged]), [], bible))
})

test('legacy parentheses disappear only from citations; formatting, order and backup identity survive', () => {
  const ref = bible.parse('2 Кор 1:1')
  const label = bible.label(ref), old = '(' + label + ')'
  const text = 'До (обычные скобки) ' + old + ' после ' + old
  const from = text.indexOf(old), second = text.lastIndexOf(old)
  const entry = { ...newEntry('note'), updated: Date.now(), blocks: [{
    ...newText(text),
    runs: [{ from: 0, to: from + 1, mask: 1 }, { from: from + 1, to: from + old.length - 1, mask: 2 }, { from: second, to: text.length, mask: 4 }],
    citations: [{ from, to: from + old.length, ref }, { from: second, to: second + old.length, ref }],
  }] }
  const normalized = normalizeEntryCitations(entry)
  const block = normalized.blocks[0]
  assert.equal(block.text, 'До (обычные скобки) ' + label + ' после ' + label)
  assert.deepEqual(block.citations, [{ from, to: from + label.length, ref }, { from: second - 2, to: second - 2 + label.length, ref }])
  assert.deepEqual(block.runs, [{ from: 0, to: from, mask: 1 }, { from, to: from + label.length, mask: 2 }, { from: second - 2, to: block.text.length, mask: 4 }])
  assert.deepEqual(normalizeEntryCitations(normalized), normalized)
  assert.equal(entry.blocks[0].text, text)
  assert.equal(readBackup(serialize([entry]), [], bible)[0].blocks[0].text, block.text)
  assert.deepEqual(readBackup(serialize([normalized]), [entry], bible), [])
})
