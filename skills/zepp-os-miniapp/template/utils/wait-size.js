// The encoder keeps writing after stop(): the file is final when two
// consecutive readings agree and are not empty. Free of @zos imports.
// Resolves with the last reading, which may be 0 or still growing at the limit.
export async function waitForStableSize(sizeOf, sleep, { interval = 400, tries = 20 } = {}) {
  let last = -1
  let size = 0
  for (let read = 1; read <= tries; read++) {
    size = sizeOf()
    if (size > 0 && size === last) return size
    last = size
    if (read < tries) await sleep(interval)
  }
  return size
}
