import { test } from 'node:test'
import assert from 'node:assert/strict'
import { watch, resetWatch } from './fake-watch.mjs'

let launches = 0

// A fresh launch of a page; storage survives, as on the watch.
async function open(name, shape = 'r') {
  let page
  watch.widgets = []
  globalThis.Page = (definition) => { page = definition }
  await import(`../page/${name}.js?shape=${shape}&launch=${launches++}`)
  page.build()
  return page
}

const texts = () => watch.widgets.filter((w) => w.type !== 'FILL_RECT').map((w) => w.text)
const tap = (text) => watch.widgets.find((w) => w.type === 'BUTTON' && w.text === text).click_func()
const minute = () => watch.minuteListeners.forEach((callback) => callback())

test('shows steps and count; a tap is saved at once', async () => {
  resetWatch()
  await open('index')
  assert.deepEqual(texts(), ['steps 6240', '0', 'goal 8', '+1', 'history'])
  tap('+1')
  assert.equal(texts()[1], '1')
  await open('index')
  assert.equal(texts()[1], '1')
})

test('vibrates once, when the goal is reached', async () => {
  resetWatch()
  await open('index')
  for (let i = 0; i < 7; i++) tap('+1')
  assert.equal(watch.vibrations, 0)
  tap('+1')
  tap('+1')
  assert.equal(watch.vibrations, 1)
  assert.equal(texts()[1], '9')
  await open('index')
  assert.equal(watch.vibrations, 1)
})

test('midnight with the app open', async () => {
  resetWatch()
  const page = await open('index')
  tap('+1')
  watch.date = [2026, 12, 25]
  minute()
  assert.equal(texts()[1], '0')
  watch.date = [2026, 12, 26]
  tap('+1') // before the minute event
  assert.equal(texts()[1], '1')
  page.onDestroy()
  watch.date = [2026, 12, 27]
  minute()
  assert.equal(texts()[1], '1', 'a closed page must not draw')
})

test('follows the steps until the page is closed', async () => {
  resetWatch()
  const page = await open('index')
  watch.steps = 6250
  watch.stepListeners.forEach((callback) => callback())
  assert.equal(texts()[0], 'steps 6250')
  page.onDestroy()
  assert.equal(watch.stepListeners.size, 0)
})

for (const steps of ['denied', undefined, NaN]) {
  test(`steps not readable (${steps}): no line, the rest works`, async () => {
    resetWatch({ steps })
    const page = await open('index')
    assert.equal(texts()[0], '')
    tap('+1')
    assert.equal(texts()[1], '1')
    page.onDestroy()
  })
}

test('history: the days, or a message when there are none', async () => {
  resetWatch()
  await open('index')
  tap('+1')
  tap('history')
  assert.deepEqual(watch.pushed, ['page/history'])
  await open('history')
  assert.deepEqual(texts(), ['last_days', 'thu', '1'])
  resetWatch()
  await open('history')
  assert.deepEqual(texts(), ['last_days', 'empty'])
})

const week = JSON.stringify([18, 19, 20, 21, 22, 23, 24].map((d) => ({ day: `2026-12-${d}`, count: 1 })))
const onRound = ({ x, y, w, h }) =>
  [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].every(([a, b]) => Math.hypot(a - 240, b - 240) <= 240)
// The first 64 px of a square screen belong to the status bar.
const onSquare = ({ x, y, w, h }) => x >= 0 && x + w <= 390 && y >= 64 && y + h <= 450

for (const [shape, visible, width, height] of [['r', onRound, 480, 480], ['s', onSquare, 390, 450]]) {
  test(`everything is on the visible part of the screen: ${shape}`, async () => {
    resetWatch()
    await open('index', shape)
    assert.deepEqual(watch.widgets.filter((w) => !visible(w)), [])
    await open('history', shape)
    assert.deepEqual(watch.widgets.filter((w) => !visible(w)), [])
    resetWatch({ store: new Map([['days', week]]) })
    await open('history', shape)
    const texts = watch.widgets.filter((w) => w.type === 'TEXT')
    assert.equal(texts.length, 15)
    // Title and first two days without scrolling; every other day at some point of the scroll,
    // which ends where the lowest widget ends.
    assert.deepEqual(texts.slice(0, 5).filter((w) => !visible(w)), [])
    const end = Math.max(...watch.widgets.map((w) => w.y + w.h)) - height
    const reachable = (w) => Array.from({ length: end + 1 }, (_, y) => y).some((y) => visible({ ...w, y: w.y - y }))
    assert.deepEqual(texts.filter((w) => !reachable(w)), [])
    assert.ok(watch.widgets.every((w) => w.x >= 0 && w.x + w.w <= width))
  })
}
