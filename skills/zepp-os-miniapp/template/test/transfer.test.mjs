import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bridgeRequest } from '../utils/bridge.js'
import { sendRecording, toBase64 } from '../utils/transfer.js'
import { createFakePhone } from './fake-phone.mjs'

const BYTES = Uint8Array.from({ length: 61234 }, (_, i) => (i * 7 + (i >> 8)) & 0xff)
const ITEM = { id: '1797073200000-abc', createdAt: 1797073200000, durationMs: 9800 }

function send(phone, { bytes = BYTES, chunkBytes, progress = [] } = {}) {
  return sendRecording(
    {
      request: (method, path, options) => bridgeRequest(phone.page, method, path, options),
      reader: { size: bytes.length, read: (at, length) => bytes.subarray(at, at + length) },
      tick: async () => {},
      onProgress: (...p) => progress.push(p),
      chunkBytes,
    },
    ITEM,
  )
}
const paths = (phone) => phone.requests.map((r) => r.path.split(`${ITEM.id}/`)[1])

test('base64 matches Node and yields every 6 KB', async () => {
  for (const length of [0, 1, 2, 3, 6143, 6144, 6145, 24576]) {
    let ticks = 0
    const part = BYTES.subarray(0, length)
    assert.equal(await toBase64(part, async () => { ticks++ }), Buffer.from(part).toString('base64'))
    assert.equal(ticks, Math.ceil(length / 6144))
  }
})

test('import: complete, chunks, complete', async () => {
  const phone = createFakePhone()
  const progress = []
  assert.equal(await send(phone, { progress }), 'imported')
  assert.deepEqual(phone.imported.get(ITEM.id), Buffer.from(BYTES))
  assert.deepEqual(paths(phone), ['complete', 'chunks/0', 'chunks/1', 'chunks/2', 'complete'])
  assert.deepEqual(progress, [[1, 3], [2, 3], [3, 3]])
  const { sha256, ...meta } = JSON.parse(phone.requests[0].body)
  assert.match(sha256, /^[0-9a-f]{64}$/)
  assert.deepEqual(meta, {
    protocolVersion: 1, createdAt: 1797073200000, durationMs: 9800, codec: 'zepp-opus', byteLength: 61234, chunkCount: 3,
  })
  assert.deepEqual(phone.requests[1].headers, {
    'x-bridge-token': 'CHANGE_ME', 'content-type': 'text/plain', 'x-content-encoding': 'base64',
  })
})

test('duplicate sends no chunk', async () => {
  const phone = createFakePhone()
  phone.imported.set(ITEM.id, Buffer.from(BYTES))
  assert.equal(await send(phone), 'duplicate')
  assert.deepEqual(paths(phone), ['complete'])
})

test('a lost chunk is resent alone', async () => {
  const phone = createFakePhone()
  let lost = false
  phone.lose = (n) => n === 1 && !lost && (lost = true)
  assert.equal(await send(phone), 'imported')
  assert.deepEqual(paths(phone).slice(4), ['complete', 'chunks/1', 'complete'])
})

const failures = {
  'always missing': [(p) => { p.lose = (n) => n === 0 }, 'temporary', 'incomplete'],
  hash: [(p) => { p.corrupt = true }, 'hash', undefined],
  conflict: [(p) => p.imported.set(ITEM.id, Buffer.from('other')), 'rejected', 'conflict'],
  'phone down': [(p) => { p.down = true }, 'temporary', 'network'],
  'HTTP 500': [(p) => { p.status = 500 }, 'temporary', 'server'],
  'HTTP 401': [(p) => { p.status = 401 }, 'token', undefined],
  'HTTP 404': [(p) => { p.status = 404 }, 'unexpected', 'HTTP 404'],
  'not JSON': [(p) => { p.raw = '<html>' }, 'unexpected', 'HTTP 200'],
  'unknown status': [(p) => { p.raw = '{"status":"what"}' }, 'unexpected', 'reply'],
  'missing out of range': [(p) => { p.raw = '{"status":"missing","missing":[3]}' }, 'unexpected', 'reply'],
}
for (const [name, [prepare, kind, reason]] of Object.entries(failures)) {
  test(`failure: ${name}`, async () => {
    const phone = createFakePhone()
    prepare(phone)
    await assert.rejects(send(phone), (e) => e.kind === kind && e.reason === reason)
  })
}

test('failure: version', async () => {
  await assert.rejects(send(createFakePhone({ protocolVersion: 2 })), { kind: 'version' })
})

test('chunk size not a multiple of 3', async () => {
  const phone = createFakePhone()
  await assert.rejects(send(phone, { chunkBytes: 1000 }), /multiple of 3/)
  assert.equal(phone.requests.length, 0)
})
