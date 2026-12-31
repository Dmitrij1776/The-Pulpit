import { contentKey, decodeEntry, newId, type Entry } from './library.ts'
import type { Scripture } from './references.ts'

// Every browser writes only its own file. Clocks record which edits a browser
// has seen, so an offline edit can't silently replace an independent edit.
type Clock = Record<string, number>
type Row = { id: string; revision: string; clock: Clock; entry: Entry | null }
export type Replica = { device: string; rows: Row[] }
export const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id)

export function decodeReplica(data: unknown, scripture: Scripture): Replica {
  const fail = () => { throw new Error('Повреждены данные Pulpit в Google Drive. Синхронизация остановлена.') }
  const doc = data as Replica & { format: string }
  if (doc?.format !== 'pulpit-1' || !validId(doc.device) || !Array.isArray(doc.rows)) fail()
  const seen = new Set<string>()
  const rows = doc.rows.map(row => {
    if (!validId(row?.id) || seen.has(row.id) || !validId(row.revision) ||
        !row.clock || !Object.keys(row.clock).length ||
        !Object.entries(row.clock).every(([k,v]) => validId(k) && Number.isSafeInteger(v) && v > 0)) fail()
    seen.add(row.id)
    const entry = row.entry === null ? null : { ...decodeEntry(row.entry, scripture), id: row.id }
    return { id: row.id, revision: row.revision, clock: row.clock, entry }
  })
  return { device: doc.device, rows }
}

function dominates(a: Row, b: Row) {
  return Object.entries(b.clock).every(([k,v]) => (a.clock[k] ?? 0) >= v) &&
    Object.entries(a.clock).some(([k,v]) => v > (b.clock[k] ?? 0))
}

export function same(a?: Entry | null, b?: Entry | null) {
  return a && b ? a.updated === b.updated && contentKey(a) === contentKey(b) : !a && !b
}

export function merge(base: Replica, local: Entry[], remote: Replica[], editing?: string) {
  const { device } = base
  const entries = new Map(local.map(e => [e.id, e]))
  const own = new Map(base.rows.map(r => [r.id, r]))
  for (const id of new Set([...entries.keys(), ...own.keys()])) {
    const row = own.get(id)
    const entry = entries.get(id) ?? null
    if (same(row?.entry, entry)) continue
    const clock = { ...row?.clock }
    clock[device] = (clock[device] ?? 0) + 1
    own.set(id, { id, revision: newId(), clock, entry })
  }

  const groups = new Map<string, Row[]>()
  for (const row of [...own.values(), ...remote.flatMap(r => r.rows)]) {
    const group = groups.get(row.id) ?? []
    if (!group.some(other => other.revision === row.revision || (same(other.entry, row.entry) &&
      JSON.stringify(Object.entries(other.clock).sort()) === JSON.stringify(Object.entries(row.clock).sort())))) group.push(row)
    groups.set(row.id, group)
  }

  const rows: Row[] = []
  let deferred = false
  let conflicts = 0
  for (const [id, group] of groups) {
    const heads = group.filter(r => !group.some(other => dominates(other, r)))
      .sort((a,b) => a.revision < b.revision ? -1 : 1)
    const first = heads[0]
    if (id === editing && (heads.length > 1 || !same(first.entry, entries.get(id)))) {
      deferred = true
      const previous = own.get(id)
      if (previous) rows.push(previous)
      continue
    }
    if (heads.length === 1) {
      rows.push(first)
      continue
    }
    const clock: Clock = {}
    for (const head of heads) {
      for (const [key, count] of Object.entries(head.clock)) clock[key] = Math.max(clock[key] ?? 0, count)
    }
    // A concurrent edit survives deletion. Use stable IDs so independently
    // resolved conflicts on two browsers produce the same copies.
    const live = heads.filter(h => h.entry)
    rows.push({ id, revision: newId(), clock, entry: live[0]?.entry ?? null })
    for (const head of live.slice(1)) {
      if (groups.has(head.revision) || contentKey(head.entry!) === contentKey(live[0].entry!)) continue
      conflicts++
      const entry = { ...head.entry!, id: head.revision, title: (head.entry!.title || 'Без названия') + ' (копия)' }
      rows.push({ id: entry.id, revision: newId(), clock, entry })
    }
  }
  return { replica: { device, rows }, deferred, conflicts }
}
