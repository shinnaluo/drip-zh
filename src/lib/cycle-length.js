// 21–35 天是临床常用的「正常周期」区间。这个阈值有两处用户可见的口径：
// 统计页算「不规律几次」，分享摘要里解释这个数字。以前两边各写一份常量，
// 改一处另一处不说话，数字和解释就会互相打架。
export const IRREGULAR_CYCLE_MIN_DAYS = 21
export const IRREGULAR_CYCLE_MAX_DAYS = 35

export const isIrregularCycleLength = (length) =>
  typeof length === 'number' &&
  (length < IRREGULAR_CYCLE_MIN_DAYS || length > IRREGULAR_CYCLE_MAX_DAYS)

// 预测只看最近这么多个周期：越久远的周期对当下参考价值越低。
// 这个数字同时决定三件事，必须只有一个来源：预测中心（getPredictionCycleLength）、
// 预测区间（cycle.js 的 getPredictionBand）、受孕估计（conception-probability.js）。
// 以前这三处各写一份 6，改一处另两处不说话，中心与区间就会指向不同的样本。
export const CYCLES_FOR_PREDICTION = 6

// 「一个周期最多算到第几天」也是同一类口径：cycle.js 用它判「周期是否超长」
// 和「记录是否断档」，temperature-insights.js 用它决定哪些日期还算本周期。
// 以前两处各写一个 99，改一处另一处不说话：首页体温摘要会把 99 天以外的
// 日期算进「本周期被跳过的天数」，而周期长度那侧已经不认这些天了。
export const DEFAULT_MAX_CYCLE_LENGTH = 99

// 预测用的中心值：一半看最近一个周期，一半看最近六个的均值。
// 入参需按「从最新到最旧」排列，与 getAllCycleLengths 的输出一致。

export function getPredictionCycleLength(cycleLengths) {
  if (!cycleLengths || !cycleLengths.length) return null
  const recent = cycleLengths.slice(0, CYCLES_FOR_PREDICTION)
  const mean = recent.reduce((sum, length) => sum + length, 0) / recent.length
  const blended = 0.5 * cycleLengths[0] + 0.5 * mean
  return Math.round(blended)
}

// 取分位数（线性插值）：用来划出不对称的预测区间。
// 周期长度是右偏的（20–56 天这种），对称的 ±标准差盖不住长尾。
export function getQuantile(cycleLengths, quantile) {
  const sorted = [...cycleLengths].sort((a, b) => a - b)
  if (sorted.length === 1) return sorted[0]
  const position = quantile * (sorted.length - 1)
  const lower = Math.floor(position)
  const upper = Math.ceil(position)
  const fraction = position - lower
  return sorted[lower] + (sorted[upper] - sorted[lower]) * fraction
}

export function getCycleLengthStats(cycleLengths) {
  throwIfArgsAreNotInRequiredFormat(cycleLengths)
  const cycleLengthStats = {}
  // 复制一份再排序：原地排序会把调用方的数组（往往是 getAllCycleLengths
  // 的结果）打乱，后面的「最近一次」之类的取数就全错了
  const sortedCycleLengths = [...cycleLengths].sort((a, b) => {
    return a - b
  })
  cycleLengthStats.minimum = sortedCycleLengths[0]
  cycleLengthStats.maximum = sortedCycleLengths[cycleLengths.length - 1]
  cycleLengthStats.mean =
    Math.round((cycleLengths.reduce(getSum) / cycleLengths.length) * 100) / 100
  // median
  if (cycleLengths.length % 2 === 1) {
    cycleLengthStats.median =
      sortedCycleLengths[(cycleLengths.length + 1) / 2 - 1]
  } else {
    const middle = cycleLengths.length / 2
    cycleLengthStats.median =
      (sortedCycleLengths[middle - 1] + sortedCycleLengths[middle]) / 2
  }
  // corrected standard deviation (based on unbiased sample variance)
  if (cycleLengths.length > 1) {
    const sumOfSquares = cycleLengths
      .map((cycleLength) => {
        return Math.pow(cycleLength - cycleLengthStats.mean, 2)
      })
      .reduce(getSum)
    cycleLengthStats.stdDeviation =
      Math.round(Math.sqrt(sumOfSquares / (cycleLengths.length - 1)) * 100) /
      100
  } else {
    cycleLengthStats.stdDeviation = null
  }
  return cycleLengthStats
}

function getSum(total, num) {
  return total + num
}

function throwIfArgsAreNotInRequiredFormat(cycleLengths) {
  if (!Array.isArray(cycleLengths)) throw new Error('Input should be an array.')
  if (cycleLengths.length < 1)
    throw new Error('Input array should not be empty.')
  cycleLengths.forEach((cycleLength) => {
    if (typeof cycleLength !== 'number' || Number.isNaN(cycleLength))
      throw new Error('Elements in the array should be of type number.')
  })
}
