// Just enough of @zos/* to run the pages in Node. It proves the logic of the
// pages, not the behaviour of the real APIs.
export const watch = {}

export function resetWatch(changes = {}) {
  Object.assign(watch, {
    date: [2026, 12, 24],
    steps: 6240, // 'denied': the sensor cannot be created
    store: new Map(),
    widgets: [],
    pushed: [],
    vibrations: 0,
    stepListeners: new Set(),
    minuteListeners: [],
  }, changes)
}

resetWatch()

// @zos/ui, @zos/utils, @zos/i18n
export const widget = { TEXT: 'TEXT', BUTTON: 'BUTTON', FILL_RECT: 'FILL_RECT' }
export const prop = { TEXT: 'TEXT' }
export const align = { LEFT: 'LEFT', RIGHT: 'RIGHT', CENTER_H: 'CENTER_H', CENTER_V: 'CENTER_V' }
export const px = (value) => value
export const getText = (key) => key
export function createWidget(type, options) {
  const created = {
    type,
    ...options,
    setProperty(key, value) { if (key === prop.TEXT) created.text = value },
  }
  watch.widgets.push(created)
  return created
}

// @zos/router, @zos/storage
export const push = ({ url }) => { watch.pushed.push(url) }
export const localStorage = {
  getItem: (key, fallback) => (watch.store.has(key) ? watch.store.get(key) : fallback),
  setItem: (key, value) => { watch.store.set(key, value) },
}

// @zos/sensor
export class Time {
  getFullYear() { return watch.date[0] }
  getMonth() { return watch.date[1] }
  getDate() { return watch.date[2] }
  onPerMinute(callback) { watch.minuteListeners.push(callback) }
}

export class Step {
  constructor() { if (watch.steps === 'denied') throw new Error('permission denied') }
  getCurrent() { return watch.steps }
  onChange(callback) { watch.stepListeners.add(callback) }
  offChange(callback) { watch.stepListeners.delete(callback) }
}

export const VIBRATOR_SCENE_DURATION = 'DURATION'
export class Vibrator {
  start() { watch.vibrations++ }
}
