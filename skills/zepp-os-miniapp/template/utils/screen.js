import {
  setPageBrightTime,
  resetPageBrightTime,
  pauseDropWristScreenOff,
  resetDropWristScreenOff,
} from '@zos/display'

// With the screen off the page is paused and the system closes the mini app
// after 10 s, so both the timeout and the wrist gesture must be held.
export function holdScreen(ms) {
  setPageBrightTime({ brightTime: ms })
  pauseDropWristScreenOff({ duration: ms })
}

export function releaseScreen() {
  resetPageBrightTime()
  resetDropWristScreenOff()
}
