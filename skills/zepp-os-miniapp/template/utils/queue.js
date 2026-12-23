// Recordings waiting for the phone, kept in localStorage so they survive app
// exit and watch restart. Free of @zos imports: the page passes localStorage in.
export const QUEUE_KEY = 'pendingRecordings'

// storage: getItem(key, fallback) and setItem(key, value), like @zos/storage.
// Every operation reads, changes and writes back: nothing is cached in memory.
export function createQueue(storage) {
  function list() {
    try {
      const items = JSON.parse(storage.getItem(QUEUE_KEY, '[]'))
      return Array.isArray(items) ? items : []
    } catch (e) {
      return []
    }
  }

  function save(items) {
    storage.setItem(QUEUE_KEY, JSON.stringify(items))
  }

  return {
    list,
    add(item) {
      save(list().concat([item]))
    },
    update(id, patch) {
      save(list().map((item) => (item.id === id ? Object.assign({}, item, patch) : item)))
    },
    remove(id) {
      save(list().filter((item) => item.id !== id))
    },
  }
}

// Entries left in `recording` by an interrupted session: kept as `queued` when
// the file has audio (duration unknown, so 0), otherwise dropped with the file.
export function recoverInterrupted(queue, fileSize, removeFile) {
  let recovered = 0
  let dropped = 0
  for (const item of queue.list()) {
    if (item.state !== 'recording') continue
    if (fileSize(item.file) > 0) {
      queue.update(item.id, { state: 'queued', durationMs: 0 })
      recovered++
    } else {
      queue.remove(item.id)
      removeFile(item.file)
      dropped++
    }
  }
  return { recovered, dropped }
}
