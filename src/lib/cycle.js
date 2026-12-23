import * as joda from '@js-joda/core'
import {
  CYCLES_FOR_PREDICTION,
  DEFAULT_MAX_CYCLE_LENGTH,
  getCycleLengthStats,
  getPredictionCycleLength,
  getQuantile,
} from './cycle-length'

const LocalDate = joda.LocalDate
const DAYS = joda.ChronoUnit.DAYS

function buildConfig(opts) {
  let bleedingDaysSortedByDate
  let cycleStartsSortedByDate
  let cycleDaysSortedByDate
  let fixedTodayDate
  let maxBreakInBleeding
  let maxCycleLength
  let minCyclesForPrediction

  if (!opts) {
    // we only want to require (and run) the db module
    // when not running the tests
    bleedingDaysSortedByDate = require('../db').getBleedingDaysSortedByDate()
    cycleStartsSortedByDate = require('../db').getCycleStartsSortedByDate()
    cycleDaysSortedByDate = require('../db').getCycleDaysSortedByDate()

    fixedTodayDate = null
    maxBreakInBleeding = 1
    maxCycleLength = DEFAULT_MAX_CYCLE_LENGTH
    minCyclesForPrediction = 3
  } else {
    bleedingDaysSortedByDate = opts.bleedingDaysSortedByDate || []
    cycleStartsSortedByDate = opts.cycleStartsSortedByDate || []
    cycleDaysSortedByDate = opts.cycleDaysSortedByDate || []
    fixedTodayDate = opts.todayDate || null
    maxBreakInBleeding = opts.maxBreakInBleeding || 1
    maxCycleLength = opts.maxCycleLength || DEFAULT_MAX_CYCLE_LENGTH
    minCyclesForPrediction = opts.minCyclesForPrediction || 3
  }

  function getLastMensesStartForDay(targetDateString) {
    return cycleStartsSortedByDate.find(
      (start) => start.date <= targetDateString
    )
  }

  // 图表对横轴每一列、体温摘要对每一天都要问一次「这是周期第几天」，
  // 每次都要在周期起点里线性找一遍、再 parse 两个日期。
  // 周期起点在这个模块实例里不会变（写库时 dbVersion +1，实例整个重建），
  // 所以按日期字符串记结果：同一天重复问只算一次。
  const cycleDayNumberCache = new Map()
  const CYCLE_DAY_CACHE_LIMIT = 5000

  function getCycleDayNumber(targetDateString) {
    const cached = cycleDayNumberCache.get(targetDateString)
    // 结果可能是 null（没有起点 / 超过 99 天），所以不能只判真值
    if (cached !== undefined) return cached
    const computed = computeCycleDayNumber(targetDateString)
    // 上限只为了防止病态输入（几万个不同日期）把内存顶起来
    if (cycleDayNumberCache.size >= CYCLE_DAY_CACHE_LIMIT) {
      cycleDayNumberCache.clear()
    }
    cycleDayNumberCache.set(targetDateString, computed)
    return computed
  }

  function computeCycleDayNumber(targetDateString) {
    const lastMensesStart = getLastMensesStartForDay(targetDateString)
    if (!lastMensesStart) return null
    const targetDate = LocalDate.parse(targetDateString)
    const lastMensesLocalDate = LocalDate.parse(lastMensesStart.date)
    const diffInDays = lastMensesLocalDate.until(targetDate, DAYS)
    // take maxCycleLength into account (we don't display cycle day numbers higher than 99 at the moment)
    if (diffInDays >= maxCycleLength) return null
    // cycle starts at day 1
    return diffInDays + 1
  }

  function getPreviousCycle(dateString) {
    const cycleStart = getLastMensesStartForDay(dateString)
    if (!cycleStart) return null
    const i = cycleStartsSortedByDate.indexOf(cycleStart)
    const earlierCycleStart = cycleStartsSortedByDate[i + 1]
    if (!earlierCycleStart) return null
    return getCycleByStartDay(earlierCycleStart)
  }

  function getCyclesBefore(targetCycleStartDay) {
    const startFromHere = cycleStartsSortedByDate.findIndex((start) => {
      return start.date < targetCycleStartDay.date
    })
    if (startFromHere < 0) return null
    return (
      cycleStartsSortedByDate
        .slice(startFromHere)
        .map((start) => getCycleByStartDay(start))
        // filter the ones exceeding maxCycleLength, those are null
        .filter((cycle) => cycle)
    )
  }

  function findIndexOfDay(day, daysSortedByDate) {
    return daysSortedByDate.findIndex((d) => d.date === day.date)
  }

  function getNextCycleStartDay(startDay, startsSortedByDate) {
    const cycleStartIndex = findIndexOfDay(startDay, startsSortedByDate)
    return startsSortedByDate[cycleStartIndex - 1]
  }

  function getTodayDate() {
    // 测试里可以注入固定日期，生产环境取真实今天
    return fixedTodayDate || LocalDate.now().toString()
  }

  function getCycleLength(startDate, endDate) {
    return LocalDate.parse(startDate).until(LocalDate.parse(endDate), DAYS)
  }

  function isValidCycle(startDate, endDate) {
    return getCycleLength(startDate, endDate) <= maxCycleLength
  }

  function getCycleByStartDay(startDay, todayDate) {
    let cycleEndDate = todayDate || getTodayDate()
    let cycleEndIndex = 0

    const nextCycleStart = getNextCycleStartDay(
      startDay,
      cycleStartsSortedByDate
    )

    if (nextCycleStart) {
      const nextCycleIndex = findIndexOfDay(
        nextCycleStart,
        cycleDaysSortedByDate
      )
      cycleEndIndex = nextCycleIndex + 1
      cycleEndDate = nextCycleStart.date
    }

    if (isValidCycle(startDay.date, cycleEndDate)) {
      const cycleStartIndex = findIndexOfDay(startDay, cycleDaysSortedByDate)
      return cycleDaysSortedByDate.slice(cycleEndIndex, cycleStartIndex + 1)
    }

    return null
  }

  function getCycleForDay(dayOrDate, todayDate) {
    const dateString =
      typeof dayOrDate === 'string' ? dayOrDate : dayOrDate.date
    const cycleStart = getLastMensesStartForDay(dateString)
    if (!cycleStart) return null
    return getCycleByStartDay(cycleStart, todayDate)
  }

  function isMensesStart(cycleDay) {
    if (!cycleDay.bleeding || cycleDay.bleeding.exclude) return false
    if (noBleedingDayWithinThresholdBefore(cycleDay)) return true
    return false

    // checks that there are no relevant bleeding days before
    // the input cycleDay (returns boolean)
    function noBleedingDayWithinThresholdBefore(candidateDay) {
      const localDate = LocalDate.parse(candidateDay.date)
      const threshold = localDate.minusDays(maxBreakInBleeding + 1).toString()
      const bleedingDays = bleedingDaysSortedByDate
      const index = bleedingDays.findIndex(
        (day) => day.date === candidateDay.date
      )
      const candidates = bleedingDays.slice(index + 1)
      return !candidates.some((day) => {
        return day.date >= threshold && !day.bleeding.exclude
      })
    }
  }

  // returns all bleeding days that belong to one menses directly following
  // the cycle day. used to set or clear new cycle starts when the target day
  // changes
  function getMensesDaysRightAfter(cycleDay) {
    const bleedingDays = bleedingDaysSortedByDate
      .filter((d) => !d.bleeding.exclude)
      .reverse()
    const firstFollowingBleedingDayIndex = bleedingDays.findIndex((day) => {
      return day.date > cycleDay.date
    })
    return recurse(cycleDay, firstFollowingBleedingDayIndex, [])

    // we look at the current bleeding day as well as the next, and decide
    // whether they belong to one menses. if they do, we collect them, once
    // they don't, we're done
    function recurse(day, nextIndex, mensesDays) {
      const next = bleedingDays[nextIndex]
      if (!next) return mensesDays
      if (!isWithinThreshold(day, next)) return mensesDays
      mensesDays.unshift(next)
      return recurse(next, nextIndex + 1, mensesDays)
    }

    // checks whether the two days belong to one menses episode
    function isWithinThreshold(bleedingDay, nextBleedingDay) {
      const localDate = LocalDate.parse(bleedingDay.date)
      const threshold = localDate.plusDays(maxBreakInBleeding + 1).toString()
      return nextBleedingDay.date <= threshold
    }
  }

  // 起点列表和 maxCycleLength 在这个实例里都不会变（写库时 dbVersion +1、
  // 实例整个重建），而这几个数每次都是同一套：200 个起点时一次调用要
  // 1.5 ms，全花在重新 parse 每个起点上。首页一屏就调两次（预测窗口一次、
  // 不规律告警一次），统计页、图表页、日历页各还有一次。
  // 所以整表只算一次；返回时拷一份，调用方 sort/push 都改不到缓存。
  let cachedCycleLengths = null

  function getAllCycleLengths() {
    if (!cachedCycleLengths) {
      cachedCycleLengths = cycleStartsSortedByDate
        .map((day) => LocalDate.parse(day.date))
        .map((cycleStart, i, startsAsLocalDates) => {
          if (i === cycleStartsSortedByDate.length - 1) return null
          const prevCycleStart = startsAsLocalDates[i + 1]
          return prevCycleStart.until(cycleStart, DAYS)
        })
        // 必须排除 ≤0：未来日期被误标成周期起点时会算出负长度，
        // 旧条件 length && length <= max 只挡住 0，负数照样进预测把中心拉小
        .filter((length) => length > 0 && length <= maxCycleLength)
    }
    return cachedCycleLengths.slice()
  }

  // 预测只看最近 6 个周期（CYCLES_FOR_PREDICTION，定义在 cycle-length 里）：
  // 越久远的周期对当下参考价值越低
  // 单侧最多给到 18 天。以前是 12：这批真实数据最长 56 天、最短 20 天，
  // 跨度 36 天，±12 根本盖不住长尾——名义 90% 的区间实际只覆盖 73%。
  // 放到 18 之后覆盖率 82%，代价是平均宽 3 天。
  // 一次给 3 个窗口；本周期已经超期时最多往后推 64 步（每步 ≥5 天，
  // 足够跨过 99 天的断档上限），防止病态数据把循环拖死
  const PREDICTION_WINDOWS = 3
  const MAX_PREDICTION_STEPS = 64
  const MAX_BAND = 18
  // 5%–95% 分位：在这批真实数据上覆盖约 82% 的实际来潮日
  const BAND_QUANTILES = [0.05, 0.95]

  // 返回相对中心的偏移（天），负数在前、正数在后；
  // 用分位数而不是 ±标准差：周期长度是右偏的，对称区间盖不住长尾
  function getPredictionBand(cycleLengths, center) {
    const recent = cycleLengths.slice(0, CYCLES_FOR_PREDICTION)
    if (recent.length < 3) {
      const sd =
        recent.length > 1 ? getCycleLengthStats([...recent]).stdDeviation : 2
      const variation = Math.max(1, Math.min(3, Math.round(sd || 2)))
      return { low: -variation, high: variation }
    }
    const lowLength = getQuantile(recent, BAND_QUANTILES[0])
    const highLength = getQuantile(recent, BAND_QUANTILES[1])
    let low = Math.round(lowLength) - center
    let high = Math.round(highLength) - center
    // 至少 ±1 天，最多 ±MAX_BAND
    low = Math.max(-MAX_BAND, Math.min(low, -1))
    high = Math.min(MAX_BAND, Math.max(high, 1))
    return { low, high }
  }

  // 每个预测窗口 = { dates, center }：center 是「最可能的那天」。
  // 日历以前用「数组正中间」当实心格，窗口被今天截断、或天数是偶数时
  // 实心就整段消失或往前漂，所以这里把中心日一并给出去。
  function getPredictionWindows() {
    const allCycleLengths = getAllCycleLengths()
    // 取最近 6 个；getAllCycleLengths 是从最新到最旧
    const cycleLengths = allCycleLengths.slice(0, CYCLES_FOR_PREDICTION)

    if (cycleLengths.length < minCyclesForPrediction) {
      return []
    }

    const periodDistance = getPredictionCycleLength(cycleLengths)
    const band = getPredictionBand(cycleLengths, periodDistance)
    if (periodDistance + band.low < 5) {
      // otherwise predictions overlap
      return []
    }
    const allMensesStarts = cycleStartsSortedByDate
    const today = LocalDate.parse(getTodayDate())
    const lastStartDate = LocalDate.parse(allMensesStarts[0].date)
    const currentCycleLength = lastStartDate.until(today, DAYS)
    // 距上次经期已经超过 maxCycleLength：不是「周期长」，而是记录断档了。
    // 这种情况上限里既不能把预测画到过去（以前会画出几个月前的经期），
    // 也不能从几个月前的起点往后推——直接不给预测，让首页去提示记录。
    if (currentCycleLength > maxCycleLength) return []
    // 预测出来的经期起点永远不该是过去：以前只在「本周期还没超期」时才过滤，
    // 一旦本周期已经过了预测日，就把整段画在过去了
    const earliestPossible = currentCycleLength >= 0 ? today.plusDays(1) : null
    const predictedMenses = []
    let lastStart = lastStartDate
    // 本周期已经超过预测日时，前几个窗口会整体落在过去；
    // 以前遇到第一个空窗口就 break，于是「超期」直接等于「完全没有预测」。
    // 现在跳过落在过去的窗口，继续往后找，直到拿到 3 个未来窗口。
    for (let step = 0; step < MAX_PREDICTION_STEPS; step++) {
      if (predictedMenses.length >= PREDICTION_WINDOWS) break
      lastStart = lastStart.plusDays(periodDistance)
      const nextPredictedDates = []
      for (let offset = band.low; offset <= band.high; offset++) {
        const candidate = lastStart.plusDays(offset)
        if (earliestPossible && candidate.isBefore(earliestPossible)) continue
        nextPredictedDates.push(candidate.toString())
      }
      if (!nextPredictedDates.length) continue
      predictedMenses.push({
        dates: nextPredictedDates,
        center: lastStart.toString(),
      })
    }
    return predictedMenses
  }

  function getPredictedMenses() {
    return getPredictionWindows().map((window) => window.dates)
  }

  // 已到本周期第 cycleDay 天还没来潮时，未来 days 天内来潮的概率：
  // P(cycleLength <= cycleDay + days | cycleLength > cycleDay)
  function getProbabilityOfStartWithin(days) {
    const todayDateString = getTodayDate()
    const cycleDayNumber = getCycleDayNumber(todayDateString)
    if (!cycleDayNumber) return null
    const cycleLengths = getAllCycleLengths().slice(0, CYCLES_FOR_PREDICTION)
    if (cycleLengths.length < minCyclesForPrediction) return null
    const target = cycleDayNumber + days
    // 权重 = 越近越高，与其它预测口径保持一致
    const total = cycleLengths.length
    let startedInWindow = 0
    let notStartedYet = 0
    cycleLengths.forEach((length, i) => {
      const weight = total - i
      if (length <= cycleDayNumber) {
        // 这个周期长度已经过去，说明今天还没来只是个「迟到」情形，
        // 计数不计入条件概率的样本
        return
      }
      notStartedYet += weight
      if (length <= target) startedInWindow += weight
    })
    if (!notStartedYet) return null
    return startedInWindow / notStartedYet
  }

  // 经期天数：从起点往后，按「两段出血日间隔不超过 maxBreakInBleeding+1」
  // 串起来的那一节出血算一次经期，天数 = 这一节的天数 + 起点那天自己。
  // 以前每个周期起点都调一次 getMensesDaysRightAfter，每次都要把整张出血表
  // filter + reverse 一遍再从头部 findIndex，复杂度 O(周期数 × 出血天数)：
  // 40 个周期、约 180 天出血时，一次 getStats 就要 2.7 ms，而统计页和首页
  // 每次渲染都要算一次。这里把出血表按时间正序建一次索引、把每段末尾的
  // 「合并阈值」一并预计算，指针随起点从新到旧单调下移，整体降到
  // O(出血天数 + 各段天数之和)。结果与 getMensesDaysRightAfter 逐项一致
  // （cycle-stats.spec.js 用固定数据锁住）。
  function buildMensesIndex() {
    const bleedingChronological = bleedingDaysSortedByDate
      .filter((day) => !day.bleeding.exclude)
      .reverse()
    const mergeThresholds = bleedingChronological.map((day) =>
      LocalDate.parse(day.date)
        .plusDays(maxBreakInBleeding + 1)
        .toString()
    )
    return { bleedingChronological, mergeThresholds }
  }

  // 索引只依赖出血日，而这个 config 实例绑定在某个 dbVersion 上（写库会让
  // 版本 +1、实例整个重建），所以同一实例内只建一次，多次渲染都复用。
  let mensesIndex = null

  function getMensesIndex() {
    if (!mensesIndex) mensesIndex = buildMensesIndex()
    return mensesIndex
  }

  // 起点日期、已走完周期的长度、每段经期天数，都只由库里的数据决定，
  // 同一实例内不会变。所以整张表只算一次；每次调用只重算「正在进行中的
  // 本周期长度」（它跟着今天走），再逐个拷一份新对象出去，避免调用方
  // 改坏缓存。
  let staticStats = null

  function buildStaticStats() {
    const { bleedingChronological, mergeThresholds } = getMensesIndex()
    // 起点按日期从新到旧排列，所以「起点之后的第一天」下标只会往小走
    let firstAfterIndex = bleedingChronological.length - 1

    return cycleStartsSortedByDate.map((day, i) => {
      let cycleLength = null
      if (i > 0) {
        // for all other cylces, subtract the previous start date from the current start date
        const parsedDay = LocalDate.parse(day.date)
        const parsedPreviousCycleStartDay = LocalDate.parse(
          cycleStartsSortedByDate[i - 1].date
        )
        cycleLength = parsedDay.until(parsedPreviousCycleStartDay, DAYS)
      }

      // 找到「起点之后的第一天」：指针只往小走，均摊 O(1)
      while (
        firstAfterIndex >= 0 &&
        bleedingChronological[firstAfterIndex].date > day.date
      ) {
        firstAfterIndex -= 1
      }
      const firstAfter = firstAfterIndex + 1

      // 从这一天起把间隔不超过阈值的出血日串成一段
      let bleedingLength = 1
      let mergeUntil = LocalDate.parse(day.date)
        .plusDays(maxBreakInBleeding + 1)
        .toString()
      for (let k = firstAfter; k < bleedingChronological.length; k++) {
        if (bleedingChronological[k].date > mergeUntil) break
        bleedingLength += 1
        mergeUntil = mergeThresholds[k]
      }

      return { date: day.date, cycleLength, bleedingLength }
    })
  }

  const getStats = () => {
    const cached = staticStats || (staticStats = buildStaticStats())
    if (!cached.length) return []
    // 第一个是正在进行中的本周期，长度等于今天是第几天
    const currentCycleLength = getCycleDayNumber(getTodayDate())
    return cached.map((entry, i) =>
      i === 0 ? { ...entry, cycleLength: currentCycleLength } : { ...entry }
    )
  }

  return {
    getCycleDayNumber,
    getCycleForDay,
    getPreviousCycle,
    getCyclesBefore,
    getAllCycleLengths,
    getPredictedMenses,
    getPredictionWindows,
    getProbabilityOfStartWithin,
    isMensesStart,
    getMensesDaysRightAfter,
    getCycleByStartDay,
    getStats,
  }
}

// 一次渲染里 cycleModule() 往往被调十几次（首页 4 次、图表 3 次…），
// 每次都重建闭包、重读三个列表纯属浪费。写库时 dbVersion 会 +1，
// 用版本号当缓存键，数据一变就自动重建。
let cachedConfig = null
let cachedDbVersion = -1

export default function config(opts) {
  if (opts) return buildConfig(opts)

  const db = require('../db')
  const version = typeof db.getDbVersion === 'function' ? db.getDbVersion() : -1
  if (cachedConfig && cachedDbVersion === version) return cachedConfig

  cachedConfig = buildConfig()
  cachedDbVersion = version
  return cachedConfig
}
