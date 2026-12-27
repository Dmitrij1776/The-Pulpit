import test from 'node:test'
import assert from 'node:assert/strict'
import { readingProgress } from '../src/reading-progress.ts'

test('reading progress uses the real end of the sermon, not padding beyond it', () => {
  assert.equal(readingProgress(0, 2500, 500), 0)
  assert.equal(readingProgress(1000, 2500, 500), 50)
  assert.equal(readingProgress(1999, 2500, 500), 99)
  assert.equal(readingProgress(2000, 2500, 500), 100)
  assert.equal(readingProgress(2200, 2500, 500), 100)
  assert.equal(readingProgress(-50, 2500, 500), 0)
})
test('short sermons do not need a progress rail; resizing changes the remaining distance', () => {
  assert.equal(readingProgress(0, 420, 500), null)
  assert.equal(readingProgress(0, 500, 500), null)
  assert.equal(readingProgress(250, 1000, 500), 50)
  assert.equal(readingProgress(250, 1000, 750), 100)
})
