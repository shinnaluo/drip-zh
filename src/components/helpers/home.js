import { ChronoUnit, LocalDate } from '@js-joda/core'

import { formatDateForShortText } from './format-date'

// 兼容两种入参：['2026-01-01', …][] 与 [{ dates, center }]
// center 是预测中心日（最可能来潮那天），老调用方没传时退回窗口中间那天
function getFirstWindow(bleedingPrediction) {
  if (!bleedingPrediction || !bleedingPrediction.length) return null

  const first = bleedingPrediction[0]
  if (Array.isArray(first)) {
    if (!first.length) return null
    return { dates: first, center: first[Math.floor((first.length - 1) / 2)] }
  }
  if (!first || !first.dates || !first.dates.length) return null
  return {
    dates: first.dates,
    center:
      first.center || first.dates[Math.floor((first.dates.length - 1) / 2)],
  }
}

// 一百多天没记新周期时，三个预测窗口全落在今天之前。
// 日历那边已经不再把圈画到过去（buildPredictionByDate），首页的
// 预测行却还照样念「你的月经可能是在 8 月 20 日至 22 日之间开始的」——
// 和首屏「距上次经期开始 120 天」互相打架，也没有任何可执行的信息。
export function hasOnlyPastPredictions(bleedingPrediction, todayString) {
  if (!bleedingPrediction || !bleedingPrediction.length) return false
  return bleedingPrediction.every((window) => {
    const dates = Array.isArray(window) ? window : window && window.dates
    if (!dates || !dates.length) return true
    return dates[dates.length - 1] < todayString
  })
}

export function determinePredictionText(bleedingPrediction, t) {
  const window = getFirstWindow(bleedingPrediction)
  if (!window) return t('labels.bleedingPrediction.noPrediction')

  const todayDate = LocalDate.now()
  const predictedBleedingStart = LocalDate.parse(window.dates[0])
  const predictedBleedingEnd = LocalDate.parse(
    window.dates[window.dates.length - 1]
  )
  const predictedCenter = LocalDate.parse(window.center)
  const startDays = todayDate.until(predictedBleedingStart, ChronoUnit.DAYS)

  if (todayDate.isBefore(predictedBleedingStart)) {
    if (startDays <= 1) {
      return t('cycleDay.bleedingPrediction.futureSoon', {
        end: formatDateForShortText(predictedBleedingEnd),
      })
    }
    // 以前是「1 至 22 天后开始」：把 ±10 天的窗口压成一句天数区间，
    // 跨度能到 21 天，等于没说。改成给具体日期，并把中点单独点出来。
    return t('cycleDay.bleedingPrediction.futureRange', {
      center: formatDateForShortText(predictedCenter),
      start: formatDateForShortText(predictedBleedingStart),
      end: formatDateForShortText(predictedBleedingEnd),
    })
  }

  if (todayDate.isAfter(predictedBleedingEnd)) {
    return t('cycleDay.bleedingPrediction.past', {
      start: formatDateForShortText(predictedBleedingStart),
      end: formatDateForShortText(predictedBleedingEnd),
    })
  }

  return t('cycleDay.bleedingPrediction.day', {
    count: todayDate.until(predictedBleedingEnd, ChronoUnit.DAYS),
  })
}

// 最近一次「已经走完」的经期长度。
// 统计页的 latestBleeding 取的是已完成周期，首页以前直接拿 getStats()[0]
// （进行中周期），同一个数在两页对不上，还会在经期第 8 天正常延后时误报「经期过长」。
export function getLatestCompletedBleedingLength(stats) {
  if (!stats || !stats.length) return null
  for (let i = 1; i < stats.length; i++) {
    const length = stats[i] && stats[i].bleedingLength
    if (typeof length === 'number' && length > 0) return length
  }
  // 只有一个周期时退回到它本身：否则新用户永远看不到这条提示
  const first = stats[0] && stats[0].bleedingLength
  return typeof first === 'number' && first > 0 ? first : null
}

// 孕周 / 预产期。抽成纯函数是为了能单独测：
// 以前这段内联在组件里，超过 400 天的兜底逻辑没人验证过。
// 打开怀孕模式时，末次月经默认按「当前周期第 N 天」倒推：
// 第 1 天就是今天，第 5 天就是 4 天前。没有周期数字（记录太少、
// 或者距上次经期已超过 99 天）就以今天兜底。
export function guessLmpEpochDay(todayEpochDay, cycleDayNumber) {
  const offset = cycleDayNumber ? cycleDayNumber - 1 : 0
  return todayEpochDay - offset
}

// 界面上的末次月经是不是「推算来的」：按同一套算法现算再比，
// 不再存一个会过期的布尔值（详见 customization/index.js 里的注释）
export function isGuessedLmp(lmp, todayEpochDay, cycleDayNumber) {
  const lmpDate = parseLmpDate(lmp)
  if (!lmpDate) return false
  return (
    lmpDate.toEpochDay() === guessLmpEpochDay(todayEpochDay, cycleDayNumber)
  )
}

// 打开怀孕模式时到底用哪个末次月经：
// 用户手选过、而且还在孕期窗口内（今天往前 280 天内）就沿用它。
// 以前每次打开都按「周期第 N 天」重算，关一次再开回来，孕周和预产期
// 会悄悄往后挪几天，界面上也不说一句 —— 手填的日期不该被推算值顶掉。
export const MAX_DAYS_SINCE_LMP = 280

export function resolveLmpOnEnable({
  storedLmp,
  todayEpochDay,
  cycleDayNumber,
}) {
  const guessed = LocalDate.ofEpochDay(
    guessLmpEpochDay(todayEpochDay, cycleDayNumber)
  ).toString()
  if (!storedLmp) return guessed
  try {
    const daysSinceLmp = todayEpochDay - LocalDate.parse(storedLmp).toEpochDay()
    // 上次怀孕留下的日期多半已经超过 280 天，那种要重新推算
    if (daysSinceLmp >= 0 && daysSinceLmp <= MAX_DAYS_SINCE_LMP) {
      return storedLmp
    }
  } catch {
    // 存的日期坏了（旧版本/导入的设置）就当没有，回落到推算值
  }
  return guessed
}

// 设置是从备份文件回填的，日期可能是坏字符串：
// 统一从这里解析，坏值当作「还没填」，不要让它抛到界面上
export function parseLmpDate(lmp) {
  if (!lmp) return null
  try {
    return LocalDate.parse(lmp)
  } catch {
    return null
  }
}

export function getPregnancyInfo(pregnancy, todayEpochDay) {
  if (!pregnancy || !pregnancy.enabled) return null
  const lmpDate = parseLmpDate(pregnancy.lmp)
  if (!lmpDate) return null
  const lmpEpochDay = lmpDate.toEpochDay()
  const daysSinceLmp = todayEpochDay - lmpEpochDay
  if (daysSinceLmp < 0 || daysSinceLmp > 400) return null
  return {
    week: Math.floor(daysSinceLmp / 7),
    days: daysSinceLmp % 7,
    dueDate: lmpDate.plusDays(280).toString(),
    isOverdue: daysSinceLmp - 280 >= 0,
    overdueDays: daysSinceLmp - 280,
  }
}
