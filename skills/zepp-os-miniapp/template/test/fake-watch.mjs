// Just enough of @zos/* and ZML to run page/index.js in Node. It proves the
// logic of the page, not the behaviour of the real APIs.
export const watch = { files: new Map(), store: new Map(), text: '', held: false, audio: null, denyMic: false }

// @zos/ui, @zos/i18n and the layout
export const widget = { TEXT: 'TEXT', BUTTON: 'BUTTON' }
export const prop = { TEXT: 'TEXT', MORE: 'MORE' }
export const STATUS = {}
export const BUTTON = {}
export const getText = (key) => key
export function createWidget(type, options) {
  if (type === widget.BUTTON) watch.click = options.click_func
  return { setProperty: (key, value) => { if (key === prop.TEXT) watch.text = value } }
}

// @zeppos/zml
export const BasePage = (page) => Object.assign(page, { error() {}, httpRequest: (request) => watch.phone.page.httpRequest(request) })

// @zos/storage, @zos/timer, @zos/display
export const localStorage = {
  getItem: (key, fallback) => (watch.store.has(key) ? watch.store.get(key) : fallback),
  setItem: (key, value) => watch.store.set(key, value),
}
// 100 times faster than real life
const setFast = (fn, ms) => globalThis.setTimeout(fn, ms / 100)
const clearFast = (timer) => globalThis.clearTimeout(timer)
export { setFast as setTimeout, clearFast as clearTimeout }
export const setPageBrightTime = () => { watch.held = true }
export const resetPageBrightTime = () => { watch.held = false }
export const pauseDropWristScreenOff = () => {}
export const resetDropWristScreenOff = () => {}

// @zos/app, @zos/media
export const queryPermission = () => [watch.denyMic ? 0 : 2]
export const requestPermission = () => 1
export const id = { RECORDER: 1 }
export const codec = { OPUS: 1 }
export function create() {
  let file
  return {
    event: { STOP: 'stop' },
    addEventListener() {}, // STOP never arrives: the fallback has to work
    setFormat: (_, options) => { file = options.target_file.replace('data://', '') },
    start() {},
    stop: () => { if (watch.audio) watch.files.set(file, watch.audio) },
  }
}

// @zos/fs
export const O_RDONLY = 0
export const statSync = ({ path }) => (watch.files.has(path) ? { size: watch.files.get(path).length } : undefined)
export const rmSync = ({ path }) => (watch.files.delete(path) ? 0 : -1)
export const openSync = ({ path }) => path
export const closeSync = () => 0
export function readSync({ fd, buffer, options: { length, position } }) {
  const part = watch.files.get(fd).subarray(position, position + length)
  new Uint8Array(buffer).set(part)
  return part.length
}
