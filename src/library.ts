import { openDB, type DBSchema } from 'idb'
import type { Edition, Passage, Scripture } from './references.ts'

export type Theme = 'light' | 'dark' | 'sepia'
export type Translation = 'ru' | 'en' | 'both'
export type Preferences = { theme: Theme; fontSize: number; translation: Translation }
export const defaults: Preferences = { theme: 'light', fontSize: 20, translation: 'ru' }
export type Kind = 'sermon' | 'note'
export const colors = {
  blue: 'Синий', violet: 'Фиолетовый', green: 'Зеленый', teal: 'Бирюзовый',
  amber: 'Янтарный', red: 'Красный', rose: 'Розовый',
}
export type Color = keyof typeof colors
export type Appearance = { background?: Color; ink?: Color; scale?: number }
// Offsets are UTF-16 indices in the plain text, like DOM selection offsets.
export type Run = { from: number; to: number; mask: number }
export type Citation = { from: number; to: number; ref: Passage }
export type TextBlock = Appearance & { id: string; type: 'text'; text: string; heading: boolean; runs?: Run[]; citations?: Citation[] }
export type VerseBlock = Appearance & { id: string; type: 'verse'; ref: Passage; emphasis?: Partial<Record<Edition, Run[]>> }
export type Block = TextBlock | VerseBlock
export type Entry = {
  id: string
  kind: Kind
  title: string
  blocks: Block[]
  updated: number
}
export const kindName = { sermon: 'Проповедь', note: 'Заметка' }
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
  n => n.toString(16).padStart(2, '0')).join('')

export const newText = (text = ''): TextBlock => ({ id: newId(), type: 'text', text, heading: false })
export const newEntry = (kind: Kind): Entry => ({
  id: newId(), kind, title: '', blocks: [newText()], updated: 0,
})

// Older versions stored decorative parentheses inside marked references.
// Remove only those two characters, remapping citation and formatting offsets;
// leave ordinary parenthesized prose intact. Loaded entries are not rewritten
// in storage until the user actually saves an edit.
export function unbracketCitations(block: TextBlock): TextBlock {
  const citations = block.citations ?? []
  const removed = citations.flatMap(({ from, to }) =>
    to - from > 2 && block.text[from] === '(' && block.text[to - 1] === ')' ? [from, to - 1] : [])
  if (!removed.length) return block
  const remap = (offset: number) => {
    let lo = 0, hi = removed.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (removed[mid] < offset) lo = mid + 1
      else hi = mid
    }
    return offset - lo
  }
  let text = '', start = 0
  for (const index of removed) {
    text += block.text.slice(start, index)
    start = index + 1
  }
  text += block.text.slice(start)
  const runs: Run[] = []
  for (const run of block.runs ?? []) {
    const from = remap(run.from), to = remap(run.to)
    if (from >= to) continue
    const last = runs.at(-1)
    if (last && last.to === from && last.mask === run.mask) last.to = to
    else runs.push({ ...run, from, to })
  }
  return { ...block, text, runs, citations: citations.map(c => ({
    ...c, from: remap(c.from), to: remap(c.to),
  })) }
}

export function normalizeEntryCitations(entry: Entry): Entry {
  return { ...entry, blocks: entry.blocks.map(block => block.type === 'text' ? unbracketCitations(block) : block) }
}

export function isEmpty(entry: Entry) {
  return !entry.title.trim() && entry.blocks.every(b => b.type === 'text' && !b.text.trim())
}

export function displayTitle(entry: Entry, scripture: Scripture | null, translation: Translation) {
  if (entry.title.trim()) return entry.title.trim()
  for (const b of entry.blocks) {
    if (b.type === 'text' && b.text.trim()) return b.text.trim().split('\n')[0].slice(0, 100)
    if (b.type === 'verse' && scripture) return scripture.label(b.ref, translation === 'en' ? 'en' : 'ru')
  }
  return kindName[entry.kind] + ' без названия'
}

// Keep lists as ordinary text: indentation and bullet survive export/import,
// and formatting offsets still address the actual characters.
export const bulletPrefix = '\u2002• '
export function bulletEdits(before: string, after: string) {
  if (before === after) return []
  let start = 0
  while (start < before.length && start < after.length && before[start] === after[start]) start++
  let suffix = 0
  while (suffix < before.length - start && suffix < after.length - start &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix++
  const end = after.length - suffix
  const edits: { from: number; to: number; value: string }[] = []
  for (const match of after.matchAll(/(^|\n)-[ \t]/g)) {
    const from = match.index! + match[1].length
    // Only the newly edited range, including a prefix crossing its boundary.
    if (from <= end && from + 2 >= start) edits.push({ from, to: from + 2, value: bulletPrefix })
  }
  return edits.reverse()
}

export function insertPassage(block: TextBlock, start: number, end: number, ref: Passage): Block[] {
  const before = block.text.slice(0, start).replace(/[ \t]*\n?[ \t]*$/, '')
  const after = block.text.slice(end).replace(/^[ \t]*\n/, '')
  const { background, ink, scale } = block
  const look = { background, ink, scale }
  const crop = (start: number, length: number) => block.runs?.flatMap(run => {
    const from = Math.max(run.from - start, 0)
    const to = Math.min(run.to - start, length)
    return from < to ? [{ from, to, mask: run.mask }] : []
  })
  const cropCitations = (start: number, length: number) => block.citations?.flatMap(citation =>
    citation.from >= start && citation.to <= start + length ?
      [{ ...citation, from: citation.from - start, to: citation.to - start }] : [])
  return [
    ...(before ? [{ ...block, text: before, runs: crop(0, before.length), citations: cropCitations(0, before.length) }] : []),
    { id: newId(), type: 'verse', ref, ...(!before ? look : {}) },
    { ...newText(after), ...(after ? look : {}), runs: crop(block.text.length - after.length, after.length),
      citations: cropCitations(block.text.length - after.length, after.length) },
  ]
}

interface LibrarySchema extends DBSchema {
  drive: { key: string; value: import('./merge.ts').Replica }
  entries: { key: string; value: Entry }
}
export function openLibrary() {
  return openDB<LibrarySchema>('kafedra', 2, {
    blocked() { window.dispatchEvent(new Event('kafedra-blocked')) },
    upgrade(db, old) {
      if (!old) db.createObjectStore('entries', { keyPath: 'id' })
      db.createObjectStore('drive')
    },
  })
}

export const preferencesKey = 'kafedra.settings'
export function resolvePreferences(data: unknown, systemDark: boolean): Preferences {
  if (object(data) &&
    (data.theme === 'light' || data.theme === 'dark' || data.theme === 'sepia') &&
    (data.translation === 'ru' || data.translation === 'en' || data.translation === 'both') &&
    typeof data.fontSize === 'number' && Number.isInteger(data.fontSize) &&
    data.fontSize >= 16 && data.fontSize <= 36) {
    return { theme: data.theme, translation: data.translation, fontSize: data.fontSize }
  }
  return { ...defaults, theme: systemDark ? 'dark' : 'light' }
}

export function preferences(): Preferences {
  let data: unknown = null
  try {
    data = JSON.parse(localStorage.getItem(preferencesKey) || 'null')
  } catch { /* Storage can be blocked in a private window. */ }
  const systemDark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
  return resolvePreferences(data, systemDark)
}

export function serialize(entries: Entry[]) {
  return JSON.stringify({ app: 'kafedra', version: 1, entries }, null, 2)
}

export function download(entries: Entry[]) {
  const url = URL.createObjectURL(new Blob([serialize(entries)], { type: 'application/json' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'Кафедра-' + new Date().toISOString().slice(0, 10) + '.json'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function invalidFile(): never {
  throw new Error('Проверьте файл. Нужен JSON, экспортированный из «Кафедры».')
}

function decodeRuns(value: unknown, length: number) {
  if (value !== undefined && !Array.isArray(value)) return invalidFile()
  const runs: Run[] = []
  let end = 0
  for (const run of value ?? []) {
    if (!object(run)) return invalidFile()
    const { from, to, mask } = run
    if (typeof from !== 'number' || typeof to !== 'number' || typeof mask !== 'number' ||
      ![from, to, mask].every(Number.isInteger) || from < end || to <= from ||
      to > length || mask < 1 || mask > 15) return invalidFile()
    runs.push({ from, to, mask })
    end = to
  }
  return runs
}

// Read only fields the editor uses. Rebuild identities and verify all references
// before starting the write transaction, so a bad backup cannot partly import.
function decodeBlock(block: unknown, scripture: Scripture): Block {
  if (!object(block)) return invalidFile()
  const appearance: Appearance = {}
  for (const key of ['background', 'ink'] as const) {
    const color = block[key]
    if (color === undefined) continue
    if (typeof color !== 'string' || !Object.hasOwn(colors, color)) return invalidFile()
    appearance[key] = color as Color
  }
  if (block.scale !== undefined) {
    const size = block.scale
    if (typeof size !== 'number' || size < 70 || size > 200 || size % 10) return invalidFile()
    appearance.scale = size
  }
  if (block.type === 'text' && typeof block.text === 'string') {
    const runs = decodeRuns(block.runs, block.text.length)
    const citations: Citation[] = []
    if (block.citations !== undefined && !Array.isArray(block.citations)) return invalidFile()
    let end = 0
    for (const citation of block.citations ?? []) {
      if (!object(citation) || !object(citation.ref)) return invalidFile()
      const { from, to } = citation
      const { book, chapter, first, last } = citation.ref
      if (typeof from !== 'number' || typeof to !== 'number' || !Number.isInteger(from) ||
          !Number.isInteger(to) || from < end || to <= from || to > block.text.length ||
          typeof book !== 'string' || typeof chapter !== 'number' ||
          typeof first !== 'number' || typeof last !== 'number') return invalidFile()
      const ref = { book, chapter, first, last }
      const label = block.text.slice(from, to)
      if (!scripture.isValid(ref) || !(['ru', 'en'] as const).some(lang => {
        const name = scripture.label(ref, lang)
        return label === name || label === '(' + name + ')'
      })) return invalidFile()
      citations.push({ from, to, ref })
      end = to
    }
    return unbracketCitations({ ...newText(block.text), ...appearance, heading: block.heading === true, runs, citations })
  }
  if (block.type === 'verse' && object(block.ref)) {
    const { book, chapter, first, last } = block.ref
    if (typeof book !== 'string' || typeof chapter !== 'number' ||
        typeof first !== 'number' || typeof last !== 'number') return invalidFile()
    const ref = { book, chapter, first, last }
    if (!scripture.isValid(ref)) throw new Error('В файле есть неверная ссылка на стих. Импорт отменен.')
    const emphasis: VerseBlock['emphasis'] = {}
    if (block.emphasis !== undefined) {
      if (!object(block.emphasis)) return invalidFile()
      const rows = scripture.verses(ref)
      for (const language of ['ru', 'en'] as const) {
        const length = rows.reduce((n, pair) => n + pair[language].text.length + 1 +
          (rows.length > 1 ? String(pair[language].verse).length : 0), 0)
        emphasis[language] = decodeRuns(block.emphasis[language], length)
      }
    }
    return { id: newId(), type: 'verse', ref, ...appearance, emphasis }
  }
  return invalidFile()
}

export function contentKey({ kind, title, blocks }: Entry) {
  return JSON.stringify([kind, title, blocks.map(b => [
    b.background, b.ink, b.scale ?? 100, b.type === 'text' ?
      [b.text, b.heading, b.runs?.map(r => [r.from, r.to, r.mask]) ?? [],
        b.citations?.map(c => [c.from, c.to, c.ref.book, c.ref.chapter, c.ref.first, c.ref.last]) ?? []] :
      [b.ref.book, b.ref.chapter, b.ref.first, b.ref.last, b.emphasis?.ru ?? [], b.emphasis?.en ?? []],
  ])])
}

export function decodeEntry(item: unknown, scripture: Scripture): Entry {
  if (!object(item) || !Array.isArray(item.blocks) || !item.blocks.length ||
    typeof item.title !== 'string' || (item.kind !== 'note' && item.kind !== 'sermon') ||
    typeof item.updated !== 'number' || !Number.isSafeInteger(item.updated) ||
    item.updated <= 0 || item.updated > 8640000000000000) return invalidFile()
  return {
    id: newId(), kind: item.kind, title: item.title, updated: item.updated,
    blocks: item.blocks.map(block => decodeBlock(block, scripture)),
  }
}

export function readBackup(source: string, current: Entry[], scripture: Scripture): Entry[] {
  let data: unknown
  try { data = JSON.parse(source) } catch { return invalidFile() }
  if (!object(data) || data.app !== 'kafedra' || data.version !== 1 || !Array.isArray(data.entries)) {
    return invalidFile()
  }
  const known = new Set(current.map(entry => contentKey(normalizeEntryCitations(entry))))
  const added: Entry[] = []
  for (const item of data.entries) {
    const entry = decodeEntry(item, scripture)
    const key = contentKey(entry)
    if (!known.has(key)) added.push(entry)
    known.add(key)
  }
  return added
}

// Toggle one style over a read-only quotation without storing its text.
export function toggleRuns(runs: Run[], from: number, to: number, bit: number): Run[] {
  const remove = runs.some(r => r.from < to && r.to > from && (r.mask & bit))
  const points = [...new Set([from, to, ...runs.flatMap(r => [r.from, r.to])])].sort((a, b) => a - b)
  const result: Run[] = []
  let current = 0
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i], end = points[i + 1]
    while (current < runs.length && runs[current].to <= start) current++
    let mask = runs[current]?.from <= start ? runs[current].mask : 0
    if (start >= from && end <= to) mask = remove ? mask & ~bit : mask | bit
    if (!mask) continue
    const previous = result.at(-1)
    if (previous?.to === start && previous.mask === mask) previous.to = end
    else result.push({ from: start, to: end, mask })
  }
  return result
}
