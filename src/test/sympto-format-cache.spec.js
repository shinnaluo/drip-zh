import { fertilityTrackingObservable } from '../local-storage'
import { getCycleStatusForDay } from '../lib/sympto-adapter'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}))

const mockGetCycleForDay = jest.fn()
jest.mock('../lib/cycle', () => () => ({
  getCycleForDay: mockGetCycleForDay,
  getCyclesBefore: jest.fn(),
  getPreviousCycle: jest.fn(() => null),
}))

// jest.mock 的工厂里只能引用 mock 前缀的变量；这里让工厂返回闭包，
// 闭包体在测试执行时才求值，所以用 let 也不会撞 TDZ
let mockDbVersion = 1
jest.mock('../db', () => ({
  getDbVersion: () => mockDbVersion,
  hasFertilitySymptoms: () => true,
}))

// 12 天的周期（倒序，与 db 的 getCycleForDay 输出一致）
const makeCycle = (startDate, length) => {
  const days = []
  const start = new Date(`${startDate}T00:00:00Z`)
  for (let i = 0; i < length; i++) {
    const date = new Date(start.getTime() + i * 24 * 3600 * 1000)
      .toISOString()
      .slice(0, 10)
    days.push({ date, bleeding: { value: i < 5 ? 2 : 0 } })
  }
  return days.reverse()
}

const DATE = '2026-10-21'

describe('sympto 周期格式化的按版本缓存', () => {
  beforeEach(() => {
    fertilityTrackingObservable.set(true)
    mockDbVersion += 1
    mockGetCycleForDay.mockReturnValue(makeCycle('2026-10-05', 12))
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('同一版本内重复计算不再重复深拷贝', () => {
    const stringify = jest.spyOn(JSON, 'stringify')

    getCycleStatusForDay(DATE)
    const afterFirst = stringify.mock.calls.length
    expect(afterFirst).toBeGreaterThan(0)

    getCycleStatusForDay(DATE)
    const afterSecond = stringify.mock.calls.length

    // 第二次一次 stringify 都不该发生：周期已经从缓存里取
    expect(afterSecond).toBe(afterFirst)
  })

  test('缓存命中后结果与首次计算完全一致', () => {
    const first = getCycleStatusForDay(DATE)
    const second = getCycleStatusForDay(DATE)
    expect(second).toEqual(first)
  })

  test('写库（版本号 +1）后缓存失效，重新格式化', () => {
    const stringify = jest.spyOn(JSON, 'stringify')

    getCycleStatusForDay(DATE)
    const afterFirst = stringify.mock.calls.length

    mockDbVersion += 1
    getCycleStatusForDay(DATE)
    const afterBump = stringify.mock.calls.length

    expect(afterBump).toBeGreaterThan(afterFirst)
  })

  test('同一版本内不同的周期各占一条缓存', () => {
    mockGetCycleForDay.mockReturnValue(makeCycle('2026-09-10', 10))
    const september = getCycleStatusForDay('2026-09-20')
    mockGetCycleForDay.mockReturnValue(makeCycle('2026-10-05', 12))
    const october = getCycleStatusForDay(DATE)

    // 换回 9 月的周期：应该直接命中缓存，不再深拷贝
    const stringify = jest.spyOn(JSON, 'stringify')
    mockGetCycleForDay.mockReturnValue(makeCycle('2026-09-10', 10))
    getCycleStatusForDay('2026-09-20')
    expect(stringify.mock.calls.length).toBe(0)

    expect(september).not.toBeNull()
    expect(october).not.toBeNull()
  })
})
