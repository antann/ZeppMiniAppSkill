import { px } from '@zos/utils'
import { align } from '@zos/ui'

// Square screens, designed at 390x450: the status bar takes the first 64.
const WHITE = 0xffffff
const GREY = 0x9e9e9e
const ROW = 56 // from one day to the next

export const TITLE = {
  x: px(20), y: px(72), w: px(350), h: px(40), text_size: px(28),
  color: GREY, align_h: align.LEFT, align_v: align.CENTER_V,
}

export const EMPTY = {
  x: px(20), y: px(200), w: px(350), h: px(80), text_size: px(32),
  color: WHITE, align_h: align.CENTER_H, align_v: align.CENTER_V,
}

export const dayCell = (i) => ({
  x: px(20), y: px(124 + ROW * i), w: px(220), h: px(48), text_size: px(32),
  color: WHITE, align_h: align.LEFT, align_v: align.CENTER_V,
})

export const countCell = (i) => ({
  x: px(250), y: px(124 + ROW * i), w: px(120), h: px(48), text_size: px(32),
  color: WHITE, align_h: align.RIGHT, align_v: align.CENTER_V,
})

// Black, after `count` days: some room under the last day.
export const bottomSpace = (count) => ({
  x: px(0), y: px(124 + ROW * count), w: px(390), h: px(20), color: 0x000000,
})
