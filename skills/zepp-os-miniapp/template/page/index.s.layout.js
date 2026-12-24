import { px } from '@zos/utils'
import { align } from '@zos/ui'

// Square screens, designed at 390x450: the status bar takes the first 64.
const WHITE = 0xffffff
const GREY = 0x9e9e9e

export const STEPS = {
  x: px(20), y: px(72), w: px(350), h: px(36), text_size: px(28),
  color: GREY, align_h: align.CENTER_H, align_v: align.CENTER_V,
}

export const COUNT = {
  x: px(20), y: px(110), w: px(350), h: px(112), text_size: px(96),
  color: WHITE, align_h: align.CENTER_H, align_v: align.CENTER_V,
}

export const GOAL_TEXT = {
  x: px(20), y: px(224), w: px(350), h: px(36), text_size: px(28),
  color: GREY, align_h: align.CENTER_H, align_v: align.CENTER_V,
}

export const ADD = {
  x: px(20), y: px(272), w: px(350), h: px(80), text_size: px(40),
  radius: px(40), color: WHITE, normal_color: 0x1e88e5, press_color: 0x155fa0,
}

export const HISTORY = {
  x: px(20), y: px(364), w: px(350), h: px(68), text_size: px(28),
  radius: px(34), color: WHITE, normal_color: 0x333333, press_color: 0x555555,
}
