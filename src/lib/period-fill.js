import { LocalDate } from '@js-joda/core'

// 「默认经期天数」是「标了这次开始之后，经期一般要持续几天」的意思。
// 只在两个地方用：
//   1) 标了经期起点后，把起点之后到今天为止的日子一并补上经期标记
//      （未来的日子一律不写库：未来出血会被判成新的周期起点，周期长度算成负数）
//   2) 日历上把「今天之后、本次经期预计还没结束」的日子画成浅色预计经期
export const DEFAULT_PERIOD_LENGTH = 5
export const PERIOD_LENGTH_OPTIONS = [3, 4, 5, 6, 7]
// 超过 8 天就该警惕了，默认值本身不该把人往异常那边带
export const PERIOD_LENGTH_MIN = 1
export const PERIOD_LENGTH_MAX = 10

// 自动补出来的经期用「中等流量」，用户可以逐天改成偏少/偏多
export const AUTO_FILLED_BLEEDING_VALUE = 2

export const toPeriodLength = (value) => {
  const days = Number(value)
  if (!Number.isInteger(days)) return DEFAULT_PERIOD_LENGTH
  if (days < PERIOD_LENGTH_MIN) return PERIOD_LENGTH_MIN
  if (days > PERIOD_LENGTH_MAX) return PERIOD_LENGTH_MAX
  return days
}

// 「这天已经有出血记录了吗」：自动补齐只填空着的日子，记过的一律不动。
// 不能按真假判断——点滴出血的值是 0，是最轻的一档，不是「没记」。
// 以前写的是 day.bleeding.value || day.bleeding.exclude，用户记的点滴出血
// 会被补成中等，记过的出血量被悄悄改掉
export const isRecordedBleeding = (bleeding) => {
  if (!bleeding) return false
  if (bleeding.exclude) return true
  return typeof bleeding.value === 'number'
}

// 起点之后要补的日子：不越过今天、不越过「起点 + 默认经期天数 - 1」
export const periodFillDates = ({ start, length, today }) => {
  if (!start || !today) return []
  const days = toPeriodLength(length)
  const todayDate = LocalDate.parse(today)
  const dates = []
  for (let offset = 1; offset < days; offset++) {
    const day = LocalDate.parse(start).plusDays(offset)
    if (day.isAfter(todayDate)) break
    dates.push(day.toString())
  }
  return dates
}

// 本次经期预计还没结束的日子（只画在日历上，不进库）：
// 今天之后、到「起点 + 天数 - 1」为止；已经手动结束过的经期不再往后铺
export const estimatedPeriodDates = ({ start, length, today, endedOn }) => {
  if (!start || !today) return []
  const days = toPeriodLength(length)
  const startDate = LocalDate.parse(start)
  const todayDate = LocalDate.parse(today)
  let endDate = startDate.plusDays(days - 1)

  if (endedOn) {
    const endedDate = LocalDate.parse(endedOn)
    if (!endedDate.isBefore(startDate) && endedDate.isBefore(endDate)) {
      endDate = endedDate
    }
  }

  const dates = []
  for (let offset = 1; offset < days; offset++) {
    const day = startDate.plusDays(offset)
    if (day.isAfter(endDate)) break
    if (!day.isAfter(todayDate)) continue
    dates.push(day.toString())
  }
  return dates
}

// 这一天能不能当「经期到这天结束」的结束日：
// 它得在这次经期里，而且后面还有被补出来的经期日子
export const canEndPeriodOn = ({
  date,
  start,
  length,
  today,
  lastBleedingDate,
}) => {
  if (!date || !start || !today) return false
  if (date < start) return false
  if (date > today) return false
  const days = toPeriodLength(length)
  let endCandidate = LocalDate.parse(start).plusDays(days - 1)
  const todayDate = LocalDate.parse(today)
  if (endCandidate.isAfter(todayDate)) endCandidate = todayDate
  // 手记的长经期比默认天数还长时，结束日要按实际记到的最后一起来算
  if (lastBleedingDate) {
    const lastBleeding = LocalDate.parse(lastBleedingDate)
    if (lastBleeding.isAfter(endCandidate)) endCandidate = lastBleeding
  }
  return LocalDate.parse(date).isBefore(endCandidate)
}

// 删掉（或标成「不适用」）「这次开始」那天的经量时，
// 后面被自动补齐的日子就成了没有起点的孤立经期：它们会被重算成
// 一次新的周期起点，周期长度和预测跟着一起偏。这种时候要先把补出来的撤掉
export const dropsAutoFilledDays = ({ symptom, wasCycleStart, value }) => {
  if (symptom !== 'bleeding') return false
  if (!wasCycleStart) return false
  if (!value) return true
  return !!value.exclude
}

// 新开一次经期时，上一次的「提前结束」要不要清：
// 只有新起点落在结束标记当天或之后，才说明那次的结束已经过期。
// 补记更早的历史经期不该把当前这次的结束标记抹掉
// 「撤销」要把这次顺手清掉的「经期结束标记」还回去：
// saveSymptom 见到新起点、clearSymptom 撤回起点，都会 savePeriodEnd(null)，
// 而撤销只把经量写回去，结束标记就停在已清空的状态——用户先前点过的
// 「经期到这天结束」悄悄失效，日历又开始往后铺预计经期
export const periodEndToRestore = ({ before, after }) => {
  if (!before) return null
  if (before === after) return null
  return before
}

export const shouldClearPeriodEnd = ({ startDate, endedOn }) => {
  if (!startDate || !endedOn) return false
  return startDate >= endedOn
}
