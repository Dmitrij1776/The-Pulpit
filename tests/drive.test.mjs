import test from 'node:test'
import assert from 'node:assert/strict'
import { merge, decodeReplica } from '../src/merge.ts'
import { newEntry, newId } from '../src/library.ts'

const empty = () => ({ device: newId(), rows: [] })
const entry = { ...newEntry('note'), updated: 1, title: 'Вера' }
const first = merge(empty(), [entry], []).replica
const second = merge(empty(), [], [first]).replica
const edit = { ...entry, updated: 2, title: 'Мир' }
const edited = merge(first, [edit], []).replica
const removed = merge(second, [], []).replica

test('offline changes, remote deletes and concurrent delete/edit', () => {
  assert.equal(merge(first, [entry], [removed]).replica.rows[0].entry, null)
  assert.deepEqual(merge(second, [entry], [edited]).replica.rows[0].entry, edit)
  assert.deepEqual(merge(removed, [], [edited]).replica.rows[0].entry, edit)
  const open = merge(second, [entry], [edited], entry.id)
  assert.ok(open.deferred)
  assert.deepEqual(open.replica, second)
})

test('independent edits converge to two stable copies', () => {
  const other = { ...edit, title: 'Другая версия' }
  const offline = merge(second, [other], []).replica
  const a = merge(edited, [edit], [offline]).replica
  const b = merge(offline, [other], [edited]).replica
  const entries = doc => doc.rows.map(r => r.entry)
  assert.equal(a.rows.length, 2)
  assert.deepEqual(entries(a), entries(b))
  assert.deepEqual(merge(a, entries(a), [b, edited, offline]).replica, a)
})

test('reject invalid Drive records before merging', () => {
  const doc = { ...first, format: 'pulpit-1' }
  assert.equal(decodeReplica(doc).rows[0].entry.id, entry.id)
  assert.throws(() => decodeReplica({ ...doc, rows: [...doc.rows, ...doc.rows] }))
  assert.throws(() => decodeReplica({ ...doc, rows: [{ ...doc.rows[0], entry: {} }] }))
})
