// SHA-256 in plain JS (FIPS 180-4). On the Active 2 (firmware 7.26.0.3) the
// streaming digest of @zos/crypto silently ignored Uint8Array chunks and
// returned the hash of zero bytes, so every transfer was refused.
const K = []
const INITIAL = []

// First 32 bits of the fractional part of the square and cube roots of primes.
const fraction = (x) => ((x - Math.floor(x)) * 0x100000000) | 0
for (let n = 2; K.length < 64; n++) {
  let prime = true
  for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false
  if (!prime) continue
  if (INITIAL.length < 8) INITIAL.push(fraction(Math.pow(n, 1 / 2)))
  K.push(fraction(Math.pow(n, 1 / 3)))
}

/** `update(Uint8Array)` any number of times, then `hex()` once. */
export function createSha256() {
  const h = INITIAL.slice()
  const w = new Int32Array(64)
  const block = new Uint8Array(64)
  let used = 0
  let total = 0

  function compress(bytes, at) {
    for (let i = 0; i < 16; i++, at += 4) {
      w[i] = (bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]
    }
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15]
      const y = w[i - 2]
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
    }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], j = h[7]
    for (let i = 0; i < 64; i++) {
      const s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))
      const t1 = (j + s1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))
      const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0
      j = g
      g = f
      f = e
      e = (d + t1) | 0
      d = c
      c = b
      b = a
      a = (t1 + t2) | 0
    }
    h[0] = (h[0] + a) | 0
    h[1] = (h[1] + b) | 0
    h[2] = (h[2] + c) | 0
    h[3] = (h[3] + d) | 0
    h[4] = (h[4] + e) | 0
    h[5] = (h[5] + f) | 0
    h[6] = (h[6] + g) | 0
    h[7] = (h[7] + j) | 0
  }

  function update(bytes) {
    total += bytes.length
    let i = 0
    while (i < bytes.length) {
      if (used === 0 && bytes.length - i >= 64) {
        compress(bytes, i)
        i += 64
        continue
      }
      block[used++] = bytes[i++]
      if (used === 64) {
        compress(block, 0)
        used = 0
      }
    }
  }

  function hex() {
    const bits = total * 8
    const tail = new Uint8Array((used < 56 ? 64 : 128) - used)
    tail[0] = 0x80
    for (let i = 0; i < 8; i++) tail[tail.length - 1 - i] = Math.floor(bits / Math.pow(256, i)) % 256
    update(tail)
    return h.map((word) => ('0000000' + (word >>> 0).toString(16)).slice(-8)).join('')
  }

  return { update, hex }
}
