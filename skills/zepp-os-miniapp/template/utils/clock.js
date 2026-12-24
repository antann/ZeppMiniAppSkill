import { Time } from '@zos/sensor'
import { dayKey } from './counter'

export const time = new Time()

/** The current day on the watch, 'YYYY-MM-DD'. */
export function today() {
  return dayKey(time.getFullYear(), time.getMonth(), time.getDate())
}
