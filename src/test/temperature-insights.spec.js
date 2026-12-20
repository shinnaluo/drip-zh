import {
  MAX_SCAN_CYCLE_DAY,
  currentCycleTemperatureInsights,
} from '../lib/temperature-insights'

// 假的 cycle module：按「最后一次经期起点」算周期第几天，和 lib/cycle.js 同口径
const makeCycleDayNumber = (starts) => (date) => {
  const start = starts
    .filter((s) => s <= date)
    .sort()
    .pop()
  if (!start) return null
  const dayNumber =
    Math.round(
      (new Date(`${date}T00:00:00Z`) - new Date(`${start}T00:00:00Z`)) /
        86400000
    ) + 1
  return dayNumber >= MAX_SCAN_CYCLE_DAY ? null : dayNumber
}

const temp = (date, value, extra = {}) => ({
  date,
  temperature: { value, exclude: false },
  ...extra,
})

// db 的 getTemperatureDaysSortedByDate 是最新在前
const newestFirst = (days) =>
  [...days].sort((a, b) => (a.date < b.date ? 1 : -1))

const lowSix = (_start, month, dayFirst) =>
  [0, 1, 2, 3, 4, 5].map((offset) =>
    temp(`${month}-${String(dayFirst + offset).padStart(2, '0')}`, 36.3)
  )

describe('currentCycleTemperatureInsights', () => {
  it('只在本周期内判定升温：上一周期的升温不会被当成结果', () => {
    // 11 月那个周期确实完成了 3 over 6
    const previousCycle = [
      ...lowSix('2026-11-01', '2026-11', 1),
      temp('2026-11-07', 36.7),
      temp('2026-11-08', 36.8),
      temp('2026-11-09', 36.8),
    ]
    // 12 月新周期才记了三天
    const currentCycle = [
      temp('2026-12-01', 36.3),
      temp('2026-12-02', 36.4),
      temp('2026-12-03', 36.3),
    ]

    const result = currentCycleTemperatureInsights({
      days: newestFirst([...previousCycle, ...currentCycle]),
      cycleStartDate: '2026-12-01',
      getCycleDayNumber: makeCycleDayNumber(['2026-11-01', '2026-12-01']),
    })

    expect(result.shift).toBeNull()
    // 11 月的天数也不该算进「本周期」
    expect(result.disturbanceCount).toBe(0)
  })

  it('本周期自己完成的升温会被认出来，并给出本周期第几天', () => {
    const days = [
      ...lowSix('2026-12-01', '2026-12', 1),
      temp('2026-12-07', 36.7),
      temp('2026-12-08', 36.8),
      temp('2026-12-09', 36.8),
    ]

    const result = currentCycleTemperatureInsights({
      days: newestFirst(days),
      cycleStartDate: '2026-12-01',
      getCycleDayNumber: makeCycleDayNumber(['2026-11-01', '2026-12-01']),
    })

    expect(result.shift).not.toBeNull()
    expect(result.shift.cycleDay).toBe(7)
    expect(result.shift.coverline).toBeCloseTo(36.3, 5)
  })

  it('干扰天数只统计本周期，且被干扰的那天不进判定', () => {
    const days = [
      ...lowSix('2026-12-01', '2026-12', 1),
      temp('2026-12-07', 37.2, { disturbance: { fever: true } }),
      temp('2026-12-08', 36.8),
      temp('2026-12-09', 36.8),
      // 上一周期的干扰，不该被算进来
      temp('2026-11-05', 36.5, { disturbance: { alcohol: true } }),
    ]

    const result = currentCycleTemperatureInsights({
      days: newestFirst(days),
      cycleStartDate: '2026-12-01',
      getCycleDayNumber: makeCycleDayNumber(['2026-11-01', '2026-12-01']),
    })

    expect(result.disturbanceCount).toBe(1)
    // 发烧那天被剔掉，前三高还差一天，升温不能确认
    expect(result.shift).toBeNull()
  })

  it('被排除（exclude）的体温不参与判定', () => {
    const days = [
      ...lowSix('2026-12-01', '2026-12', 1),
      {
        date: '2026-12-07',
        temperature: { value: 36.9, exclude: true },
      },
      temp('2026-12-08', 36.8),
    ]

    const result = currentCycleTemperatureInsights({
      days: newestFirst(days),
      cycleStartDate: '2026-12-01',
      getCycleDayNumber: makeCycleDayNumber(['2026-12-01']),
    })

    expect(result.shift).toBeNull()
    expect(result.disturbanceCount).toBe(0)
  })

  it('没有周期起点（一条经期都没记过）时直接空结果', () => {
    const result = currentCycleTemperatureInsights({
      days: newestFirst(lowSix('2026-12-01', '2026-12', 1)),
      cycleStartDate: null,
      getCycleDayNumber: makeCycleDayNumber([]),
    })

    expect(result).toEqual({ shift: null, disturbanceCount: 0 })
  })

  it('超出 99 天的日期算不出周期第几天，不进判定', () => {
    const result = currentCycleTemperatureInsights({
      days: newestFirst(
        lowSix('2026-01-01', '2026-01', 1).concat([temp('2026-05-01', 36.9)])
      ),
      cycleStartDate: '2026-01-01',
      getCycleDayNumber: makeCycleDayNumber(['2026-01-01']),
    })

    expect(result.shift).toBeNull()
    expect(result.disturbanceCount).toBe(0)
  })
})
