// The Android side of references/protocol.md, written from the document.
import { createHash } from 'node:crypto'

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')

export function createFakePhone({ token = 'CHANGE_ME', protocolVersion = 1 } = {}) {
  const incoming = new Map()
  const phone = { imported: new Map(), requests: [], down: false, status: 0, raw: null, lose: () => false, corrupt: false }

  function answer({ method, url, headers, body }) {
    const path = url.replace('http://127.0.0.1:8765', '')
    phone.requests.push({ method, path, headers, body })
    if (phone.status) return { status: phone.status, body: '' }
    if (headers['x-bridge-token'] !== token) return { status: 401, body: '' }
    if (phone.raw !== null) return { status: 200, body: phone.raw }
    const [, id, action, index] = path.match(/^\/v1\/recordings\/([\w-]{1,64})\/(complete|chunks)(?:\/(\d+))?$/)
    const chunks = incoming.get(id) || new Map()
    incoming.set(id, chunks)
    if (action === 'chunks') {
      const n = Number(index)
      if (!phone.lose(n)) chunks.set(n, Buffer.from(body, 'base64'))
      return { status: 200, body: '{"status":"accepted"}' }
    }
    return { status: 200, body: JSON.stringify(complete(id, JSON.parse(body), chunks)) }
  }

  function complete(id, meta, chunks) {
    if (meta.protocolVersion !== protocolVersion) return { status: 'rejected', reason: 'version' }
    if (phone.imported.has(id)) {
      return sha(phone.imported.get(id)) === meta.sha256 ? { status: 'duplicate' } : { status: 'rejected', reason: 'conflict' }
    }
    const all = Array.from({ length: meta.chunkCount }, (_, n) => n)
    const missing = all.filter((n) => !chunks.has(n))
    if (missing.length) return { status: 'missing', missing }
    const bytes = Buffer.concat(all.map((n) => chunks.get(n)))
    if (phone.corrupt) bytes[0] ^= 1
    if (sha(bytes) !== meta.sha256 || bytes.length !== meta.byteLength) {
      incoming.delete(id)
      return { status: 'rejected', reason: 'hash' }
    }
    phone.imported.set(id, bytes)
    return { status: 'imported' }
  }

  phone.page = {
    async httpRequest(request) {
      if (phone.down) throw new Error('timeout')
      return answer(request)
    },
  }
  return phone
}
