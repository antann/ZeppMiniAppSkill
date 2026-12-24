import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCounter, dayKey, weekday } from '../utils/counter.js'

function setup(stored) {
  const store = new Map(stored === undefined ? [] : [['days', stored]])
  const storage = { getItem: (key) => store.get(key), setItem: (key, value) => store.set(key, value) }
  const clock = { day: '2026-12-24' }
  const open = () => createCounter(storage, () => clock.day)
  return { store, clock, open, counter: open() }
}

test('counts, and keeps the count after reopening', () => {
  const { counter, open } = setup()
  assert.equal(counter.count(), 0)
  assert.equal(counter.add(), 1)
  assert.equal(counter.add(), 2)
  assert.equal(open().count(), 2)
})

test('a new day starts from zero, even with the app open', () => {
  const { counter, clock } = setup()
  counter.add()
  counter.add()
  clock.day = '2026-12-25'
  assert.equal(counter.count(), 0)
  assert.equal(counter.add(), 1)
  assert.deepEqual(counter.history(), [{ day: '2026-12-25', count: 1 }, { day: '2026-12-24', count: 2 }])
})

test('keeps the last 7 days, across the end of the year', () => {
  const { counter, clock, store } = setup()
  for (const day of ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']) {
    clock.day = day
    counter.add()
  }
  assert.equal(counter.history().length, 7)
  assert.equal(counter.history()[6].day, '2026-12-28')
  assert.ok(JSON.parse(store.get('days')).length <= 14, 'the stored data does not grow forever')
})

test('days older than a week are not listed under a weekday name', () => {
  const { counter, clock } = setup()
  counter.add()
  clock.day = '2026-12-30'
  assert.equal(counter.history().length, 1)
  clock.day = '2026-12-31'
  assert.deepEqual(counter.history(), [])
})

test('a clock set back loses nothing', () => {
  const { counter, clock } = setup()
  counter.add()
  counter.add()
  clock.day = '2026-12-23'
  assert.equal(counter.add(), 1)
  clock.day = '2026-12-24'
  assert.equal(counter.count(), 2)
  assert.deepEqual(counter.history().map((entry) => entry.count), [2, 1])
})

test('a clock that restarts from 1970 does not push out a full week', () => {
  const { counter, clock } = setup()
  for (let date = 18; date <= 24; date++) {
    clock.day = `2026-12-${date}`
    counter.add()
  }
  clock.day = '1970-01-01'
  counter.add()
  clock.day = '2026-12-24'
  assert.equal(counter.history().length, 7)
  assert.equal(counter.count(), 1)
})

test('stored days are limited', () => {
  const { counter, clock, store } = setup()
  for (let date = 1; date <= 31; date++) {
    clock.day = dayKey(2026, 12, date)
    counter.add()
  }
  assert.equal(JSON.parse(store.get('days')).length, 14)
})

for (const stored of ['', '{', 'null', '{}', '5', '[null]', '[{"day":5,"count":1}]', '[{"day":"2026-12-24","count":"x"}]']) {
  test(`unreadable data means an empty history: ${stored}`, () => {
    const { counter } = setup(stored)
    assert.deepEqual(counter.history(), [])
    assert.equal(counter.add(), 1)
  })
}

test('dates and weekdays, Monday is 1', () => {
  assert.equal(dayKey(2026, 1, 5), '2026-01-05')
  assert.deepEqual(['2026-12-21', '2026-12-24', '2026-12-27'].map(weekday), [1, 4, 7])
})
