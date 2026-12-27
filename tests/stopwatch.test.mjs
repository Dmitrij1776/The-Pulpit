import test from 'node:test'
import assert from 'node:assert/strict'
import { changeStopwatch, elapsedTime, formatStopwatch, initialStopwatch } from '../src/stopwatch.ts'

test('start, pause and resume accumulate elapsed running time only', () => {
  let t = changeStopwatch(initialStopwatch(), 'start', 1000)
  assert.equal(elapsedTime(t, 4320), 3320)
  t = changeStopwatch(t, 'pause', 4320)
  assert.equal(t.phase, 'paused')
  assert.equal(elapsedTime(t, 9999), 3320)
  t = changeStopwatch(t, 'start', 10000)
  assert.equal(elapsedTime(t, 12000), 5320)
})
test('stop keeps the result, then start creates a fresh session; reset clears it', () => {
  const started = changeStopwatch(initialStopwatch(), 'start', 5000)
  let stopped = changeStopwatch(started, 'stop', 6200)
  assert.equal(stopped.phase, 'stopped')
  assert.equal(elapsedTime(stopped, 99999), 1200)
  assert.equal(changeStopwatch(stopped, 'start', 20000).elapsedMs, 0)
  stopped = changeStopwatch(changeStopwatch(started, 'pause', 7000), 'stop', 10000)
  assert.equal(elapsedTime(stopped, 99999), 2000)
  assert.deepEqual(changeStopwatch(started, 'reset', 8000), initialStopwatch())
})
test('time display supports long sermons and elapsed time after backgrounding', () => {
  const t = changeStopwatch(initialStopwatch(), 'start', 1000)
  assert.equal(formatStopwatch(elapsedTime(t, 1000)), '00:00')
  assert.equal(formatStopwatch(elapsedTime(t, 62000)), '01:01')
  assert.equal(formatStopwatch(elapsedTime(t, 3662000)), '01:01:01')
  assert.equal(elapsedTime(t, 0), 0)
})
