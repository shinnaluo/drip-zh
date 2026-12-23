/**
 * Day specific probability of conception.
 *
 * The numbers come from the North Carolina Early Pregnancy Study
 * (Wilcox, Weinberg & Baird, NEJM 1995;333:1517-21): conception only happens
 * within the six day window ending on the day of ovulation, and the estimated
 * probability per day is:
 *
 *   day -5: 0.10   day -4: 0.16   day -3: 0.14
 *   day -2: 0.27   day -1: 0.31   day  0: 0.33
 *
 * Which day of the window "today" is depends on the estimated ovulation day.
 * That estimate is uncertain, so it is modelled as a normal distribution
 * around the estimated ovulation cycle day; the probabilities of being in
 * the window are integrated over that distribution.
 */

import {
  CYCLES_FOR_PREDICTION,
  getCycleLengthStats,
  getPredictionCycleLength,
} from './cycle-length'

export const DAY_SPECIFIC_CONCEPTION_PROBABILITY = {
  '-5': 0.1,
  '-4': 0.16,
  '-3': 0.14,
  '-2': 0.27,
  '-1': 0.31,
  0: 0.33,
}

export const FERTILE_WINDOW_LENGTH = 6
// 单日受孕概率的峰值，进度条按它归一化
export const MAX_DAY_CONCEPTION_PROBABILITY = 0.33
// uncertainty of the estimated ovulation day, in days
export const DEFAULT_OVULATION_SD = 1.5
// the window never starts before this cycle day (Wilcox 2000: below 1 %)
export const EARLIEST_FERTILE_CYCLE_DAY = 4

const probabilityForOffset = (offset) =>
  DAY_SPECIFIC_CONCEPTION_PROBABILITY[String(offset)] || 0

function normalPdf(value, mean, sd) {
  const variance = sd * sd
  const exponent = -((value - mean) * (value - mean)) / (2 * variance)
  return Math.exp(exponent) / Math.sqrt(2 * Math.PI * variance)
}

/**
 * Probability that conception is possible today, given the estimated
 * ovulation day and the cycle day.
 *
 * @param {{cycleDay: number, ovulationCycleDay: number, ovulationSd?: number}} options
 * @returns {number} probability between 0 and 0.33
 */
export function getConceptionProbability({
  cycleDay,
  ovulationCycleDay,
  ovulationSd = DEFAULT_OVULATION_SD,
}) {
  if (!cycleDay || !ovulationCycleDay) return 0
  if (cycleDay < EARLIEST_FERTILE_CYCLE_DAY) return 0

  const sd = Math.max(ovulationSd, 0.5)
  // probability mass of every possible ovulation day within +-3 sd
  let totalWeight = 0
  let probability = 0

  for (let ovulation = -3; ovulation <= 3; ovulation++) {
    const estimatedOvulationDay = ovulationCycleDay + ovulation
    const weight = normalPdf(estimatedOvulationDay, ovulationCycleDay, sd)
    totalWeight += weight

    for (let offset = 0; offset < FERTILE_WINDOW_LENGTH; offset++) {
      const windowOffset = -offset
      if (cycleDay === estimatedOvulationDay + windowOffset) {
        probability += weight * probabilityForOffset(windowOffset)
      }
    }
  }

  if (!totalWeight) return 0

  const normalized = probability / totalWeight
  return Math.round(Math.min(normalized, 0.33) * 1000) / 1000
}

/**
 * Estimated ovulation cycle day.
 * Follicular phase length follows the cycle length (Wilcox 2000: R = 0.55),
 * luteal phase stays roughly constant at 14 days.
 *
 * @param {{meanCycleLength: number}} options
 * @returns {number} cycle day, at least 8
 */
export function estimateOvulationCycleDay({ meanCycleLength }) {
  if (!meanCycleLength) return 14
  return Math.max(Math.round(meanCycleLength - 14), 8)
}

/**
 * Rough textual bucket used by the UI.
 */
export function getProbabilityLevel(probability) {
  if (probability >= 0.25) return 'high'
  if (probability >= 0.12) return 'medium'
  if (probability > 0) return 'low'
  return 'none'
}

// 排卵日不确定度：周期越不稳给得越宽，夹在 [1, 6] 天
export const OVULATION_SD_MIN = 1
export const OVULATION_SD_MAX = 6

export function getOvulationSd({ stdDeviation }) {
  if (!stdDeviation) return DEFAULT_OVULATION_SD
  return Math.min(
    Math.max(1 + stdDeviation / 2, OVULATION_SD_MIN),
    OVULATION_SD_MAX
  )
}

/**
 * 首页、图表、日历共用的一套受孕估计，避免各页各算一套导致标出的
 * 易孕日对不上。易孕窗固定以估算排卵日为准：卵子在排卵后约 1 天失活，
 * 精子最多存活 5 天（Wilcox 1995），周期不稳时窗口按 SD 加宽。
 *
 * @param {number[]} cycleLengths 由新到旧排列的周期长度
 */
export function getFertilityEstimate(cycleLengths) {
  if (!cycleLengths || cycleLengths.length < 2) return null
  const recent = cycleLengths.slice(0, CYCLES_FOR_PREDICTION)
  const stats = getCycleLengthStats([...recent])
  const cycleLength = getPredictionCycleLength(recent)
  if (!cycleLength) return null
  const ovulationCycleDay = estimateOvulationCycleDay({
    meanCycleLength: cycleLength,
  })
  const ovulationSd = getOvulationSd(stats)
  const widen = Math.round(ovulationSd - DEFAULT_OVULATION_SD)
  const span = FERTILE_WINDOW_LENGTH - 2 + Math.max(0, widen)
  const start = Math.max(EARLIEST_FERTILE_CYCLE_DAY, ovulationCycleDay - span)
  const end = ovulationCycleDay + 1
  return {
    cycleLength,
    ovulationCycleDay,
    ovulationSd,
    stats,
    start,
    end,
    // 是否包含某个周期第几天
    includesCycleDay: (cycleDay) =>
      typeof cycleDay === 'number' && cycleDay >= start && cycleDay <= end,
  }
}
