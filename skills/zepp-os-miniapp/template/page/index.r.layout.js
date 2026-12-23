import { px } from '@zos/utils'
import { align, text_style } from '@zos/ui'

// Round screen, designed at 480 wide: keep content away from the corners.
export const STATUS = {
  x: px(60), y: px(110), w: px(360), h: px(100),
  color: 0xffffff, text_size: px(32),
  align_h: align.CENTER_H, align_v: align.CENTER_V, text_style: text_style.WRAP,
}

export const BUTTON = {
  x: px(90), y: px(250), w: px(300), h: px(110),
  radius: px(55), normal_color: 0x1e88e5, press_color: 0x155fa0, text_size: px(36),
}
