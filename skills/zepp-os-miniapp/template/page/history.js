import { createWidget, widget } from '@zos/ui'
import { getText } from '@zos/i18n'
import { localStorage } from '@zos/storage'
import { TITLE, EMPTY, dayCell, countCell, bottomSpace } from 'zosLoader:./history.[pf].layout.js'
import { createCounter, weekday } from '../utils/counter'
import { today } from '../utils/clock'

Page({
  build() {
    const names = [
      getText('mon'), getText('tue'), getText('wed'), getText('thu'), getText('fri'), getText('sat'), getText('sun'),
    ]
    const days = createCounter(localStorage, today).history()

    createWidget(widget.TEXT, { ...TITLE, text: getText('last_days') })
    if (days.length === 0) createWidget(widget.TEXT, { ...EMPTY, text: getText('empty') })
    // Below the screen the page scrolls by itself. The right swipe goes back.
    days.forEach(({ day, count }, i) => {
      createWidget(widget.TEXT, { ...dayCell(i), text: names[weekday(day) - 1] })
      createWidget(widget.TEXT, { ...countCell(i), text: String(count) })
    })
    if (days.length > 0) createWidget(widget.FILL_RECT, bottomSpace(days.length))
  },
})
