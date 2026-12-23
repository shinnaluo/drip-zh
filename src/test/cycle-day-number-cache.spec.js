import cycleModule from '../lib/cycle'

// getCycleDayNumber 在图表里对横轴每一列都要调一次、体温摘要对每一天调一次，
// 而周期起点在一个模块实例的生命周期内不会变。这里守住「缓存不会算错」：
// 结果一致、null 也要记住、两个实例之间不串数。
function build({ starts, todayDate }) {
  return cycleModule({
    cycleDaysSortedByDate: starts,
    bleedingDaysSortedByDate: starts,
    cycleStartsSortedByDate: starts,
    todayDate,
  })
}

const STARTS_A = [
  { date: '2021-03-01', bleeding: { value: 2 } },
  { date: '2021-01-31', bleeding: { value: 2 } },
]
const STARTS_B = [
  { date: '2021-05-01', bleeding: { value: 2 } },
  { date: '2021-04-01', bleeding: { value: 2 } },
]

describe('周期第几天按日期缓存', () => {
  test('同一天重复问结果完全一致（含 null）', () => {
    const { getCycleDayNumber } = build({ starts: STARTS_A })

    // 2021-02-01 是 2021-01-31 起的第 2 天
    expect(getCycleDayNumber('2021-02-01')).toBe(2)
    expect(getCycleDayNumber('2021-02-01')).toBe(2)
    // 起点之前的日子没有周期：null 也必须被记住（否则会被当成「没缓存过」重算）
    expect(getCycleDayNumber('2021-01-15')).toBeNull()
    expect(getCycleDayNumber('2021-01-15')).toBeNull()
  })

  test('超过 maxCycleLength 的边界值也稳定', () => {
    // 只有一次经期，整段都挂在 2021-01-31 这一个起点上
    const single = [{ date: '2021-01-31', bleeding: { value: 2 } }]
    const { getCycleDayNumber } = build({
      starts: single,
      todayDate: '2021-05-01',
    })
    // 2021-01-31 起到 2021-05-09 是 98 天，即第 99 天；再往后一天就超过上限了
    expect(getCycleDayNumber('2021-05-09')).toBe(99)
    expect(getCycleDayNumber('2021-05-10')).toBeNull()
    expect(getCycleDayNumber('2021-05-09')).toBe(99)
  })

  test('两个实例各用各的周期起点，缓存不串', () => {
    const a = build({ starts: STARTS_A })
    const b = build({ starts: STARTS_B })

    expect(a.getCycleDayNumber('2021-05-09')).toBe(70)
    // 同一个日期在 b 里是 2021-05-01 起的第 9 天
    expect(b.getCycleDayNumber('2021-05-09')).toBe(9)
    // 反过来再问一遍 a，值不能被 b 污染
    expect(a.getCycleDayNumber('2021-05-09')).toBe(70)
  })
})
