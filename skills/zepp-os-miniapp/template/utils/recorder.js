import { create, id, codec } from '@zos/media'
import { queryPermission, requestPermission } from '@zos/app'
import { statSync, rmSync } from '@zos/fs'
import { setTimeout, clearTimeout } from '@zos/timer'
import { waitForStableSize } from './wait-size'

const MIC = ['device:os.mic']
const GRANTED = 2

// Declaring the permission in app.json is not enough: the user grants it at
// runtime the first time.
export function ensureMic() {
  return new Promise((resolve) => {
    if (queryPermission({ permissions: MIC })[0] === GRANTED) return resolve(true)
    const rc = requestPermission({
      permissions: MIC,
      callback: (result) => resolve(!!result && result[0] === GRANTED),
    })
    if (rc === GRANTED) resolve(true)
    else if (rc === 1) resolve(false) // nothing can be requested
  })
}

/** Byte size of a file in the data root, 0 if it does not exist. */
export function fileSize(name) {
  const stat = statSync({ path: name })
  return (stat && stat.size) || 0
}

export function removeFile(name) {
  rmSync({ path: name })
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export class OpusRecorder {
  constructor() {
    this.recorder = create(id.RECORDER)
    this.onStop = null
    this.recorder.addEventListener(this.recorder.event.STOP, () => this.onStop && this.onStop())
  }

  // Write in the data root: the recorder does not create subfolders.
  start(file) {
    this.file = file
    this.recorder.setFormat(codec.OPUS, { target_file: `data://${file}` })
    this.recorder.start()
  }

  // Resolves with the byte size once the encoder has flushed, 0 if no data came.
  stop() {
    return new Promise((resolve) => {
      let done = false
      const begin = () => {
        if (done) return
        done = true
        clearTimeout(fallback)
        this.onStop = null
        waitForStableSize(() => fileSize(this.file), sleep).then(resolve)
      }
      const fallback = setTimeout(begin, 1500) // STOP may never arrive
      this.onStop = begin
      this.recorder.stop()
    })
  }
}
