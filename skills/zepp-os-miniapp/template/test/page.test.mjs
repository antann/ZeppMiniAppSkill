import { test } from 'node:test'
import assert from 'node:assert/strict'
import { watch } from './fake-watch.mjs'
import { createFakePhone } from './fake-phone.mjs'

const AUDIO = Uint8Array.from({ length: 30000 }, (_, i) => i & 0xff)
const queue = () => JSON.parse(watch.store.get('pendingRecordings') || '[]')
let launches = 0

// A fresh launch of the page; files and storage survive, as on the watch.
async function launch() {
  let page
  globalThis.Page = (definition) => { page = definition }
  await import(`../page/index.js?launch=${launches++}`)
  page.build()
  return page
}

function reset(changes = {}) {
  Object.assign(watch, { files: new Map(), store: new Map(), text: '', held: false, audio: AUDIO, denyMic: false }, changes)
  watch.phone = createFakePhone()
}

async function until(condition) {
  for (let i = 0; i < 300; i++) {
    if (condition()) return
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  assert.fail(`timeout, screen: ${watch.text}, queue: ${JSON.stringify(queue())}`)
}

async function record() {
  watch.click()
  await until(() => watch.text === 'recording')
  assert.equal(watch.held, true)
  watch.click()
}

test('a recording is delivered, then removed from the watch', async () => {
  reset()
  await launch()
  await record()
  await until(() => watch.text === 'delivered' && !watch.held)
  assert.deepEqual(queue(), [])
  assert.equal(watch.files.size, 0)
  assert.deepEqual([...watch.phone.imported.values()], [Buffer.from(AUDIO)])
})

test('phone absent: kept, and delivered at the next launch', async () => {
  reset()
  watch.phone.down = true
  await launch()
  await record()
  await until(() => watch.text === 'waiting_phone' && !watch.held)
  assert.equal(watch.files.size, 1)
  assert.equal(queue()[0].state, 'queued')
  watch.phone.down = false
  await launch()
  await until(() => watch.text === 'delivered')
  assert.equal(watch.files.size, 0)
})

test('app killed while recording: the file is recovered', async () => {
  const item = { id: '5-a', file: '5-a.opus', createdAt: 5, durationMs: 0, state: 'recording' }
  reset({ files: new Map([['5-a.opus', AUDIO]]), store: new Map([['pendingRecordings', JSON.stringify([item])]]) })
  await launch()
  await until(() => watch.phone.imported.has('5-a') && !queue().length)
})

test('a refused item is kept and does not block the next one', async () => {
  reset()
  const items = ['1-a', '2-b'].map((id) => ({ id, file: `${id}.opus`, createdAt: 1, durationMs: 1, state: 'queued' }))
  for (const { file } of items) watch.files.set(file, AUDIO)
  watch.store.set('pendingRecordings', JSON.stringify(items))
  watch.phone.imported.set('1-a', Buffer.from('other'))
  await launch()
  await until(() => watch.phone.imported.has('2-b') && !watch.held)
  assert.deepEqual(queue().map((i) => [i.id, i.state]), [['1-a', 'blocked']])
  assert.deepEqual([...watch.files.keys()], ['1-a.opus'])
})

test('an item whose file is gone leaves the queue and the screen', async () => {
  const item = { id: '1-a', file: '1-a.opus', createdAt: 1, durationMs: 1, state: 'queued' }
  reset({ store: new Map([['pendingRecordings', JSON.stringify([item])]]) })
  await launch()
  await until(() => !queue().length && !watch.held)
  assert.equal(watch.text, 'no_data')
})

test('leaving the page ends the recording and keeps it', async () => {
  reset()
  watch.phone.down = true
  const page = await launch()
  watch.click()
  await until(() => watch.text === 'recording')
  page.onPause()
  page.onDestroy()
  await until(() => queue()[0]?.state === 'queued')
  assert.equal(watch.held, false)
})

test('no audio and no permission leave nothing behind', async () => {
  reset({ audio: null })
  await launch()
  await record()
  await until(() => watch.text === 'no_data')
  assert.deepEqual(queue(), [])
  watch.denyMic = true
  watch.click()
  await until(() => watch.text === 'mic_denied')
  assert.deepEqual(queue(), [])
})
