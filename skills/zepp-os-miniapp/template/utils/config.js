// 127.0.0.1 is the PHONE: fetch runs in the Side Service, not on the watch.
export const BRIDGE_URL = 'http://127.0.0.1:8765'

// Must match the Android app. Any app on the phone can reach the port, so the
// server has to check it. Replace it and keep the real value out of git.
export const BRIDGE_TOKEN = 'CHANGE_ME'
