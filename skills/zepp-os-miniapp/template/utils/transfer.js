// Protocol of one recording (references/protocol.md of the skill),
// free of @zos imports so Node can test it against a fake phone.
import { createSha256 } from './sha256'

export const PROTOCOL_VERSION = 1
export const CODEC = 'zepp-opus'
// A multiple of 3, so base64 slices join without padding.
export const CHUNK_BYTES = 24 * 1024
export const MAX_ROUNDS = 3
const SLICE_BYTES = 6 * 1024
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

// kind: 'token' | 'version' | 'temporary' | 'unexpected' | 'rejected' | 'hash' | 'empty'
export function transferError(kind, reason) {
  return Object.assign(new Error(reason ? `${kind}: ${reason}` : kind), { kind, reason })
}

// Errors of bridgeRequest carry `status` only if the phone answered.
export function classify(error) {
  const status = error && error.status
  if (!status) return transferError('temporary', 'network')
  if (status === 401) return transferError('token')
  if (status >= 500) return transferError('temporary', 'server')
  return transferError('unexpected', `HTTP ${status}`)
}

// The device runtime has no btoa. Yields between slices so the UI stays alive.
export async function toBase64(bytes, tick) {
  let out = ''
  for (let start = 0; start < bytes.length; start += SLICE_BYTES) {
    const end = Math.min(bytes.length, start + SLICE_BYTES)
    for (let i = start; i < end; i += 3) {
      const b = bytes[i + 1]
      const c = bytes[i + 2]
      const n = (bytes[i] << 16) | ((b || 0) << 8) | (c || 0)
      out += B64[n >> 18] + B64[(n >> 12) & 63]
      out += b === undefined ? '=' : B64[(n >> 6) & 63]
      out += c === undefined ? '=' : B64[n & 63]
    }
    await tick()
  }
  return out
}

// deps: request(method, path, { headers, body }) → Promise<object>, like bridgeRequest;
// reader { size, read(position, length) → Uint8Array }; tick() → Promise;
// onProgress(sent, total); chunkBytes, optional.
// Resolves with 'imported' or 'duplicate', rejects with a transferError.
export async function sendRecording(deps, { id, createdAt, durationMs }) {
  const { reader, tick, onProgress, chunkBytes = CHUNK_BYTES } = deps
  if (chunkBytes % 3) throw new Error('chunkBytes must be a multiple of 3')
  const count = Math.ceil(reader.size / chunkBytes)
  const chunk = (n) => reader.read(n * chunkBytes, Math.min(chunkBytes, reader.size - n * chunkBytes))
  const post = (path, type, body, headers) =>
    deps
      .request('POST', `/v1/recordings/${encodeURIComponent(id)}/${path}`, {
        headers: Object.assign({ 'content-type': type }, headers),
        body,
      })
      .catch((error) => {
        throw classify(error)
      })

  const digest = createSha256()
  for (let n = 0; n < count; n++) {
    digest.update(chunk(n))
    await tick()
  }
  const meta = JSON.stringify({
    protocolVersion: PROTOCOL_VERSION,
    createdAt,
    durationMs,
    codec: CODEC,
    byteLength: reader.size,
    chunkCount: count,
    sha256: digest.hex(),
  })

  // `complete` first: a retry learns what the phone already has.
  for (let round = 0; ; round++) {
    const reply = await post('complete', 'application/json', meta)
    const missing = missingOf(reply, count)
    if (!missing) return reply.status
    if (round === MAX_ROUNDS) throw transferError('temporary', 'incomplete')
    let sent = count - missing.length
    for (const n of missing) {
      const body = await toBase64(chunk(n), tick)
      await post(`chunks/${n}`, 'text/plain', body, { 'x-content-encoding': 'base64' })
      onProgress(++sent, count)
    }
  }
}

// null when the phone has the recording, else the chunks it wants.
function missingOf(reply, count) {
  const { status, reason, missing } = reply
  if (status === 'imported' || status === 'duplicate') return null
  if (status === 'rejected') {
    if (reason === 'hash' || reason === 'version') throw transferError(reason)
    throw transferError('rejected', reason)
  }
  const valid =
    status === 'missing' &&
    Array.isArray(missing) &&
    missing.length > 0 &&
    missing.every((n) => Number.isInteger(n) && n >= 0 && n < count)
  if (!valid) throw transferError('unexpected', 'reply')
  return missing
}
