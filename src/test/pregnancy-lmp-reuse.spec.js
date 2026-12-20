import { LocalDate } from '@js-joda/core'
import {
  MAX_DAYS_SINCE_LMP,
  getPregnancyInfo,
  isGuessedLmp,
  parseLmpDate,
  resolveLmpOnEnable,
} from '../components/helpers/home'

const today = LocalDate.parse('2026-12-18')

describe('打开怀孕模式时沿用已经填过的末次月经', () => {
  test('没填过日期时按周期第 N 天推算', () => {
    // 周期第 5 天 → 今天往前 4 天
    expect(
      resolveLmpOnEnable({
        storedLmp: null,
        todayEpochDay: today.toEpochDay(),
        cycleDayNumber: 5,
      })
    ).toBe('2026-12-14')
  })

  test('手填的日期还在孕期窗口内就原样沿用', () => {
    // 关掉再打开怀孕模式，孕周不该从 12 周跳回 1 周
    expect(
      resolveLmpOnEnable({
        storedLmp: '2026-09-25',
        todayEpochDay: today.toEpochDay(),
        cycleDayNumber: 2,
      })
    ).toBe('2026-09-25')
  })

  test('恰好卡在窗口边界（280 天前）仍然沿用', () => {
    const boundary = today.minusDays(MAX_DAYS_SINCE_LMP).toString()
    expect(
      resolveLmpOnEnable({
        storedLmp: boundary,
        todayEpochDay: today.toEpochDay(),
        cycleDayNumber: 1,
      })
    ).toBe(boundary)
  })

  test('上一次怀孕留下的日期（超过 280 天）要重新推算', () => {
    expect(
      resolveLmpOnEnable({
        storedLmp: today.minusDays(300).toString(),
        todayEpochDay: today.toEpochDay(),
        cycleDayNumber: 3,
      })
    ).toBe('2026-12-16')
  })

  test('未来日期或坏字符串一律回落到推算值，不抛错', () => {
    const args = {
      todayEpochDay: today.toEpochDay(),
      cycleDayNumber: 1,
    }
    expect(resolveLmpOnEnable({ ...args, storedLmp: '2027-01-01' })).toBe(
      '2026-12-18'
    )
    expect(resolveLmpOnEnable({ ...args, storedLmp: 'not-a-date' })).toBe(
      '2026-12-18'
    )
  })
})

describe('末次月经是坏字符串时首页不崩', () => {
  test('当作还没填，返回空而不是抛错', () => {
    expect(
      getPregnancyInfo({ enabled: true, lmp: '2026-13-45' }, today.toEpochDay())
    ).toBeNull()
  })

  test('「这是推算的」遇到坏日期不抛错，也不再声称是推算值', () => {
    expect(isGuessedLmp('2026-13-45', today.toEpochDay(), 8)).toBe(false)
  })

  test('解析失败与没填走同一个出口，首页据此提示去补日期', () => {
    expect(parseLmpDate('2026-13-45')).toBeNull()
    expect(parseLmpDate('')).toBeNull()
    expect(parseLmpDate(null)).toBeNull()
    expect(parseLmpDate('2026-11-20').toString()).toBe('2026-11-20')
  })
})
