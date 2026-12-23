import { PRECEDING_READINGS, detectTemperatureShift } from './nfp-rules'
import { DEFAULT_MAX_CYCLE_LENGTH } from './cycle-length'

/**
 * 首页「本周期体温」摘要：3 over 6 的升温判定 + 被干扰跳过几天。
 *
 * 以前这段逻辑写在首页组件里，只按「能不能算出周期第几天」筛，
 * 于是整张体温表（跨好几个月、跨好几个周期）都被喂进判定：
 * ① 3 over 6 返回的是「最早出现的那次升温」，三个月前那次升温会被当成结果，
 *    首页就一直挂着上一周期的「本周期升温已在第 X 天确认」，本周期的升温看不到；
 * ② 「本周期有 N 天被跳过」把历史周期的天数也算了进去。
 * 所以这里先按「本周期 = 最近一次经期起点之后」截断，再判定。
 */

// 与 cycle module 的 maxCycleLength 同源：超过它的日期已经算不出周期第几天
export const MAX_SCAN_CYCLE_DAY = DEFAULT_MAX_CYCLE_LENGTH

// 睡眠不足 / 发烧 / 喝酒 / 服药 / 其他：这些天的体温不参与 3 over 6 判定
export const DISTURBANCE_KEYS = [
  'sleepless',
  'fever',
  'alcohol',
  'medication',
  'other',
]

const EMPTY = { shift: null, disturbanceCount: 0 }

const isDisturbed = (day) => {
  const disturbance = day.disturbance
  if (!disturbance) return false
  return DISTURBANCE_KEYS.some((key) => disturbance[key] === true)
}

/**
 * @param {object} input
 * @param {{date: string, temperature?: {value: number, exclude?: boolean}|null, disturbance?: object|null}[]} input.days
 *   体温记录，按日期**倒序**（db 的 getTemperatureDaysSortedByDate 就是这个顺序）
 * @param {string|null} input.cycleStartDate 本周期第一天的日期字符串
 * @param {(date: string) => number|null} input.getCycleDayNumber
 * @returns {{shift: {cycleDay: number}|null, disturbanceCount: number}}
 */
export function currentCycleTemperatureInsights({
  days = [],
  cycleStartDate,
  getCycleDayNumber,
}) {
  if (!cycleStartDate || typeof getCycleDayNumber !== 'function') return EMPTY

  const usable = []
  let disturbanceCount = 0

  days.forEach((day) => {
    if (!day || !day.date) return
    // 日期都是 YYYY-MM-DD，直接按字符串比较即可
    if (day.date < cycleStartDate) return
    const number = getCycleDayNumber(day.date)
    if (!number || number > MAX_SCAN_CYCLE_DAY) return

    if (isDisturbed(day)) {
      disturbanceCount += 1
      return
    }
    if (!day.temperature || day.temperature.exclude) return

    usable.push(day)
  })

  // 传进来是最新在前，3 over 6 需要从旧到新
  const temperatures = usable.reverse()
  if (temperatures.length < PRECEDING_READINGS + 1) {
    return { shift: null, disturbanceCount }
  }

  const values = temperatures.map((day) => day.temperature.value)
  const shift = detectTemperatureShift(values)
  if (!shift) return { shift: null, disturbanceCount }

  return {
    shift: {
      ...shift,
      cycleDay: getCycleDayNumber(temperatures[shift.shiftIndex].date),
    },
    disturbanceCount,
  }
}
