import { createWidget, widget, prop } from '@zos/ui'
import { getText } from '@zos/i18n'
import { push } from '@zos/router'
import { Step, Vibrator, VIBRATOR_SCENE_DURATION } from '@zos/sensor'
import { localStorage } from '@zos/storage'
import { STEPS, COUNT, GOAL_TEXT, ADD, HISTORY } from 'zosLoader:./index.[pf].layout.js'
import { createCounter } from '../utils/counter'
import { time, today } from '../utils/clock'

const GOAL = 8

Page({
  build() {
    this.counter = createCounter(localStorage, today)
    this.steps = createWidget(widget.TEXT, { ...STEPS, text: '' })
    this.count = createWidget(widget.TEXT, { ...COUNT, text: String(this.counter.count()) })
    createWidget(widget.TEXT, { ...GOAL_TEXT, text: `${getText('goal')} ${GOAL}` })
    createWidget(widget.BUTTON, { ...ADD, text: '+1', click_func: () => this.add() })
    createWidget(widget.BUTTON, {
      ...HISTORY,
      text: getText('history'),
      click_func: () => push({ url: 'page/history' }),
    })

    this.watchSteps()
    // The day may change with the app open. This listener cannot be removed.
    time.onPerMinute(() => {
      if (!this.destroyed) this.showCount(this.counter.count())
    })
  },

  // Saved at once: the system may close the app at any time.
  add() {
    const count = this.counter.add()
    this.showCount(count)
    if (count === GOAL) new Vibrator().start({ mode: VIBRATOR_SCENE_DURATION })
  },

  showCount(count) {
    this.count.setProperty(prop.TEXT, String(count))
  },

  // Without the sensor or its permission the line stays empty.
  watchSteps() {
    this.showSteps = () => {
      const steps = this.step.getCurrent()
      this.steps.setProperty(prop.TEXT, Number.isFinite(steps) ? `${getText('steps')} ${steps}` : '')
    }
    try {
      this.step = new Step()
      this.showSteps()
      this.step.onChange(this.showSteps)
    } catch (e) {
      console.log('steps not available', e && e.message)
    }
  },

  onDestroy() {
    this.destroyed = true
    if (this.step) this.step.offChange(this.showSteps)
  },
})
