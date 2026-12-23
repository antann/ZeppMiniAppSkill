import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createQueue, recoverInterrupted, QUEUE_KEY } from '../utils/queue.js'

// Same calls as localStorage of @zos/storage: values are strings.
function fakeStorage(initial) {
  const map = new Map(initial === undefined ? [] : [[QUEUE_KEY, initial]])
  return {
    map,
    getItem: (key, fallback) => (map.has(key) ? map.get(key) : fallback),
    setItem: (key, value) => map.set(key, String(value)),
  }
}

const item = (id, state, extra = {}) => ({ id, file: `${id}.opus`, createdAt: 1, durationMs: 0, state, ...extra })

test('empty storage is an empty queue', () => {
  assert.deepEqual(createQueue(fakeStorage()).list(), [])
})

test('corrupt JSON is an empty queue', () => {
  assert.deepEqual(createQueue(fakeStorage('{oops')).list(), [])
})

test('add, update, remove are stored as JSON', () => {
  const storage = fakeStorage()
  const queue = createQueue(storage)
  const stored = () => JSON.parse(storage.map.get('pendingRecordings'))
  queue.add(item('a', 'recording'))
  queue.add(item('b', 'queued'))
  assert.deepEqual(stored(), queue.list())
  queue.update('a', { state: 'queued', durationMs: 900 })
  assert.deepEqual(stored(), queue.list())
  assert.deepEqual(queue.list()[0], item('a', 'queued', { durationMs: 900 }))
  queue.remove('b')
  assert.deepEqual(stored(), queue.list())
  assert.deepEqual(queue.list().map((i) => i.id), ['a'])
})

test('update of a missing id changes nothing', () => {
  const queue = createQueue(fakeStorage())
  queue.add(item('a', 'queued'))
  queue.update('zzz', { state: 'recording' })
  assert.deepEqual(queue.list(), [item('a', 'queued')])
})

test('recovery: recording with audio becomes queued', () => {
  const queue = createQueue(fakeStorage())
  queue.add(item('a', 'recording', { durationMs: 0 }))
  const result = recoverInterrupted(queue, () => 2048, () => assert.fail('nothing to remove'))
  assert.deepEqual(result, { recovered: 1, dropped: 0 })
  assert.equal(queue.list()[0].state, 'queued')
  assert.equal(queue.list()[0].durationMs, 0)
})

test('recovery: recording without audio is dropped', () => {
  const queue = createQueue(fakeStorage())
  queue.add(item('a', 'recording'))
  const removed = []
  const result = recoverInterrupted(queue, () => 0, (name) => removed.push(name))
  assert.deepEqual(result, { recovered: 0, dropped: 1 })
  assert.deepEqual(queue.list(), [])
  assert.deepEqual(removed, ['a.opus'])
})

test('recovery leaves queued items alone', () => {
  const queue = createQueue(fakeStorage())
  queue.add(item('a', 'queued'))
  const result = recoverInterrupted(queue, () => 0, () => assert.fail('queued file removed'))
  assert.deepEqual(result, { recovered: 0, dropped: 0 })
  assert.deepEqual(queue.list(), [item('a', 'queued')])
})
