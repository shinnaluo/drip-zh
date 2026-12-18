import { advanceSelectedDate } from '../common/advance-today'

describe('跨零点后选中日期', () => {
  test('停在今天时推到新的一天', () => {
    expect(advanceSelectedDate('2026-12-18', '2026-12-18', '2026-12-19')).toBe(
      '2026-12-19'
    )
  })

  test('用户手动翻到的旧日期不动', () => {
    expect(advanceSelectedDate('2026-12-10', '2026-12-18', '2026-12-19')).toBe(
      '2026-12-10'
    )
  })

  test('日期没变时原样返回', () => {
    expect(advanceSelectedDate('2026-12-19', '2026-12-19', '2026-12-19')).toBe(
      '2026-12-19'
    )
  })
})
