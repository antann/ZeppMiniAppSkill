import { BRIDGE_URL, BRIDGE_TOKEN } from './config'

// Errors raised after the phone answered carry the HTTP `status`; errors
// without it mean the phone was never reached.
const answered = (status, message) => Object.assign(new Error(message), { status })

// `page` is a BasePage instance. Resolves with the parsed JSON body; rejects on
// network failure, timeout, any non-2xx status or a body that is not JSON.
export async function bridgeRequest(page, method, path, { headers = {}, body, timeout = 60000 } = {}) {
  const res = await page.httpRequest(
    {
      method,
      url: BRIDGE_URL + path,
      headers: { 'x-bridge-token': BRIDGE_TOKEN, ...headers },
      body,
      timeout, // Side Service fetch: ZML defaults to 10 s
    },
    { timeout: timeout + 10000 }, // whole BLE round trip: ZML defaults to 60 s
  )
  if (!res) throw new Error('empty response')
  // httpRequest resolves for 4xx/5xx too.
  if (!(res.status >= 200 && res.status < 300)) throw answered(res.status, `HTTP ${res.status}`)
  // Depending on the phone the body arrives as a string or already parsed.
  if (typeof res.body !== 'string') return res.body || {}
  try {
    return JSON.parse(res.body || '{}')
  } catch (e) {
    throw answered(res.status, 'body is not JSON')
  }
}
