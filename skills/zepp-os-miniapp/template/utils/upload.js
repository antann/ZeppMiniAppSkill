// The only module that joins files, timers and HTTP to the protocol.
import { openSync, readSync, closeSync, O_RDONLY } from '@zos/fs'
import { setTimeout } from '@zos/timer'
import { bridgeRequest } from './bridge'
import { fileSize } from './recorder'
import { sendRecording, transferError } from './transfer'

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

function openReader(file) {
  const fd = openSync({ path: file, flag: O_RDONLY })
  return {
    size: fileSize(file),
    read(position, length) {
      const buffer = new ArrayBuffer(length)
      const read = readSync({ fd, buffer, options: { offset: 0, length, position } })
      if (read !== length) throw new Error(`short read: ${read}/${length}`)
      return new Uint8Array(buffer)
    },
    close: () => closeSync({ fd }),
  }
}

/**
 * Sends data://<file> to the Android app, see sendRecording for the outcomes.
 * Never deletes anything; repeating it with the same id is safe.
 */
export async function uploadRecording(page, item, onProgress) {
  if (!fileSize(item.file)) throw transferError('empty')
  const reader = openReader(item.file)
  const request = (method, path, options) => bridgeRequest(page, method, path, options)
  // Keep this try/finally tiny: qjsc (zeus build) fails with "unconsistent
  // stack size" on more than one await inside it.
  try {
    return await sendRecording({ request, reader, tick, onProgress }, item)
  } finally {
    reader.close()
  }
}
