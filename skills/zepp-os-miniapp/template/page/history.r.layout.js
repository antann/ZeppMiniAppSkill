import { px } from '@zos/utils'
import { align } from '@zos/ui'

// Round screens, designed at 480x480: the corners are not visible.
const WHITE = 0xffffff
const GREY = 0x9e9e9e
const ROW = 56 // from one day to the next

export const TITLE = {
  x: px(120), y: px(56), w: px(240), h: px(44), text_size: px(28),
  color: GREY, align_h: align.CENTER_H, align_v: align.CENTER_V,
}

export const EMPTY = {
  x: px(60), y: px(200), w: px(360), h: px(80), text_size: px(32),
  color: WHITE, align_h: align.CENTER_H, align_v: align.CENTER_V,
}

export const dayCell = (i) => ({
  x: px(110), y: px(120 + ROW * i), w: px(150), h: px(48), text_size: px(32),
  color: WHITE, align_h: align.LEFT, align_v: align.CENTER_V,
})

export const countCell = (i) => ({
  x: px(270), y: px(120 + ROW * i), w: px(100), h: px(48), text_size: px(32),
  color: WHITE, align_h: align.RIGHT, align_v: align.CENTER_V,
})

// Black, after `count` days: the last day must scroll up to where the circle is wide enough.
export const bottomSpace = (count) => ({
  x: px(0), y: px(120 + ROW * count), w: px(480), h: px(80), color: 0x000000,
})
