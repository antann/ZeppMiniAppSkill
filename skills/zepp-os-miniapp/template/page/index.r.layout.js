import { px } from '@zos/utils'
import { align } from '@zos/ui'

// Round screens, designed at 480x480: the corners are not visible.
const WHITE = 0xffffff
const GREY = 0x9e9e9e

export const STEPS = {
  x: px(120), y: px(56), w: px(240), h: px(40), text_size: px(28),
  color: GREY, align_h: align.CENTER_H, align_v: align.CENTER_V,
}

export const COUNT = {
  x: px(90), y: px(104), w: px(300), h: px(120), text_size: px(104),
  color: WHITE, align_h: align.CENTER_H, align_v: align.CENTER_V,
}

export const GOAL_TEXT = {
  x: px(120), y: px(226), w: px(240), h: px(40), text_size: px(28),
  color: GREY, align_h: align.CENTER_H, align_v: align.CENTER_V,
}

export const ADD = {
  x: px(90), y: px(278), w: px(300), h: px(80), text_size: px(40),
  radius: px(40), color: WHITE, normal_color: 0x1e88e5, press_color: 0x155fa0,
}

export const HISTORY = {
  x: px(140), y: px(370), w: px(200), h: px(64), text_size: px(28),
  radius: px(32), color: WHITE, normal_color: 0x333333, press_color: 0x555555,
}
