import { test } from 'node:test'
import assert from 'node:assert/strict'
import { waitForStableSize } from '../utils/wait-size.js'

function readings(values) {
  let reads = 0
  const sizeOf = () => (typeof values === 'function' ? values(reads++) : values[Math.min(reads++, values.length - 1)])
  return { sizeOf, count: () => reads }
}

function fakeSleep() {
  const waits = []
  return { sleep: (ms) => { waits.push(ms); return Promise.resolve() }, waits }
}

test('returns once the size stops growing', async () => {
  const r = readings([0, 100, 200, 200])
  const s = fakeSleep()
  assert.equal(await waitForStableSize(r.sizeOf, s.sleep), 200)
  assert.deepEqual(s.waits, [400, 400, 400])
})

test('two equal readings at once', async () => {
  const r = readings([100, 100])
  assert.equal(await waitForStableSize(r.sizeOf, fakeSleep().sleep), 100)
  assert.equal(r.count(), 2)
})

test('never written gives 0', async () => {
  const r = readings(() => 0)
  assert.equal(await waitForStableSize(r.sizeOf, fakeSleep().sleep), 0)
  assert.equal(r.count(), 20)
})

test('still growing at the limit gives the last', async () => {
  const r = readings((i) => i + 1)
  assert.equal(await waitForStableSize(r.sizeOf, fakeSleep().sleep), 20)
  assert.equal(r.count(), 20)
})
