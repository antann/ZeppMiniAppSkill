import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createSha256 } from '../utils/sha256.js'

const data = Uint8Array.from({ length: 60000 }, (_, i) => (i * 31 + (i >> 8)) & 0xff)
const expected = (bytes) => createHash('sha256').update(bytes).digest('hex')

test('matches node:crypto for every length around the block edges', () => {
  for (let length = 0; length <= 200; length++) {
    const sha = createSha256()
    sha.update(data.subarray(0, length))
    assert.equal(sha.hex(), expected(data.subarray(0, length)), `length ${length}`)
  }
})

test('chunk size does not change the digest', () => {
  for (const size of [1, 63, 64, 65, 24576]) {
    const sha = createSha256()
    for (let i = 0; i < data.length; i += size) sha.update(data.subarray(i, i + size))
    assert.equal(sha.hex(), expected(data), `chunk ${size}`)
  }
})
