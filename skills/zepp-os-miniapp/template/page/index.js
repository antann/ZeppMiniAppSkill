import { createWidget, widget, prop } from '@zos/ui'
import { getText } from '@zos/i18n'
import { localStorage } from '@zos/storage'
import { setTimeout, clearTimeout } from '@zos/timer'
import { BasePage } from '@zeppos/zml/base-page'
import { STATUS, BUTTON } from 'zosLoader:./index.[pf].layout.js'
import { OpusRecorder, ensureMic, fileSize, removeFile } from '../utils/recorder'
import { createQueue, recoverInterrupted } from '../utils/queue'
import { holdScreen, releaseScreen } from '../utils/screen'
import { uploadRecording } from '../utils/upload'

// Audio takes about 2.5 KB/s: a longer limit also means a longer upload.
const MAX_RECORDING_MS = 60 * 1000
const HOLD_MARGIN_MS = 30 * 1000 // the encoder still has to finish the file
const SEND_HOLD_MS = 5 * 60 * 1000

Page(
  BasePage({
    // phase: idle → starting → recording → stopping → idle
    state: { phase: 'idle', sending: false, destroyed: false },

    build() {
      this.queue = createQueue(localStorage)
      this.status = createWidget(widget.TEXT, { ...STATUS, text: getText('ready') })
      this.button = createWidget(widget.BUTTON, {
        ...BUTTON,
        text: getText('record'),
        click_func: () => this.toggle(),
      })
      recoverInterrupted(this.queue, fileSize, removeFile)
      this.flush() // retry what previous sessions could not deliver
    },

    toggle() {
      if (this.state.phase === 'recording') this.finish()
      else if (this.state.phase === 'idle') this.begin()
    },

    async begin() {
      this.state.phase = 'starting'
      const granted = await ensureMic()
      if (this.state.destroyed) return
      if (!granted) return this.toIdle(getText('mic_denied'))

      const createdAt = Date.now()
      const id = `${createdAt}-${Math.floor(Math.random() * 0x7fffffff).toString(36)}`
      const item = { id, file: `${id}.opus`, createdAt, durationMs: 0, state: 'recording' }
      // Queued before the recorder starts: if the app dies while recording,
      // the next launch finds the entry and recovers the file.
      this.queue.add(item)
      holdScreen(MAX_RECORDING_MS + HOLD_MARGIN_MS)
      try {
        this.recorder = this.recorder || new OpusRecorder()
        this.recorder.start(item.file)
      } catch (e) {
        this.error('recorder failed', e && e.message)
        this.queue.remove(id)
        removeFile(item.file)
        return this.toIdle(getText('rec_failed'))
      }
      this.current = item
      this.state.phase = 'recording'
      this.show(getText('recording'), getText('stop'))
      this.limit = setTimeout(() => this.finish(), MAX_RECORDING_MS)
    },

    // Tap, time limit, pause and destroy all end here; only the first counts.
    async finish() {
      if (this.state.phase !== 'recording') return
      this.state.phase = 'stopping'
      clearTimeout(this.limit)
      const { id, createdAt, file } = this.current
      const durationMs = Date.now() - createdAt
      const size = await this.recorder.stop()
      if (size) {
        this.queue.update(id, { state: 'queued', durationMs })
      } else {
        this.queue.remove(id)
        removeFile(file)
      }
      if (this.state.destroyed) return
      this.toIdle(getText(size ? 'saved' : 'no_data'))
      this.flush()
    },

    // One item at a time, oldest first. Recording has priority: the item in
    // flight ends, the others wait. The queue is read again at every step, so
    // items recorded in the meantime are sent too.
    async flush() {
      if (this.state.sending) return
      this.state.sending = true
      let more = true
      while (more && !this.state.destroyed && this.state.phase === 'idle') {
        const item = this.queue.list().find((entry) => entry.state === 'queued')
        if (!item) break
        holdScreen(SEND_HOLD_MS)
        this.show(getText('sending'))
        const onProgress = (n, total) => this.show(`${getText('sending')} ${n}/${total}`)
        const error = await uploadRecording(this, item, onProgress).then(() => null, (e) => e)
        more = this.settle(item, error)
      }
      this.state.sending = false
      this.rest()
    },

    // False when the others would fail too: stop and try again next time.
    settle(item, error) {
      const kind = error && (error.kind || 'unexpected')
      if (!error) {
        // Only here, after `imported` or `duplicate`, the watch copy goes.
        this.queue.remove(item.id)
        removeFile(item.file)
        this.show(getText('delivered'))
        return true
      }
      this.error('upload failed', item.id, error.message)
      if (kind === 'empty') {
        this.queue.remove(item.id) // no file, nothing to deliver
        this.show(getText('no_data'))
        return true
      }
      if (kind === 'rejected') {
        // Final: kept on the watch, but it must not block the ones behind it.
        this.queue.update(item.id, { state: 'blocked', reason: error.reason })
        this.show(getText('rejected'))
        return true
      }
      this.show(getText(kind === 'temporary' ? 'waiting_phone' : `err_${kind}`))
      return false
    },

    toIdle(text) {
      this.state.phase = 'idle'
      this.rest()
      this.show(text, getText('record'))
    },

    // Recording and sending both hold the screen: let it go when neither needs it.
    rest() {
      if (this.state.phase === 'idle' && !this.state.sending) releaseScreen()
    },

    show(text, buttonText) {
      if (this.state.destroyed) return
      // An upload in progress must not overwrite the recording screen.
      if (!buttonText && this.state.phase !== 'idle') return
      this.status.setProperty(prop.TEXT, text)
      // BUTTON needs x, y, w, h in every setProperty(prop.MORE).
      if (buttonText) this.button.setProperty(prop.MORE, { ...BUTTON, text: buttonText })
    },

    onPause() {
      this.finish()
    },

    onDestroy() {
      this.finish()
      this.state.destroyed = true
      releaseScreen()
    },
  }),
)
