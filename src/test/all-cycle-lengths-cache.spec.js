import cycleModule from '../lib/cycle'

// getAllCycleLengths 现在按实例缓存：起点列表和 maxCycleLength 在实例内
// 不会变（写库时 dbVersion +1、实例整个重建），而首页一屏就调两次、
// 统计页/图表页/日历页各还有一次。这里锁住两件事：
// ① 缓存不能把结果改成「可被调用方改坏」的共享数组；
// ② 缓存不能顺手改掉口径（负长度、超过上限的长度仍要被过滤）。

const build = (starts, todayDate, extra = {}) =>
  cycleModule({
    cycleStartsSortedByDate: starts,
    cycleDaysSortedByDate: [],
    bleedingDaysSortedByDate: [],
    todayDate,
    ...extra,
  })

describe('getAllCycleLengths 的实例级缓存', () => {
  test('相邻起点相减，结果从新到旧', () => {
    const starts = [
      { date: '2021-02-26' },
      { date: '2021-01-29' },
      { date: '2021-01-01' },
    ]
    const cycle = build(starts, '2021-03-05')
    // 02-26 → 01-29 是 28 天，01-29 → 01-01 也是 28 天；
    // 最早那个起点没有上一个起点，不产出长度
    expect(cycle.getAllCycleLengths()).toEqual([28, 28])
  })

  test('第二次调用与第一次一致，且返回的是副本', () => {
    const starts = [{ date: '2021-02-26' }, { date: '2021-01-29' }]
    const cycle = build(starts, '2021-03-05')

    const first = cycle.getAllCycleLengths()
    const second = cycle.getAllCycleLengths()
    expect(second).toEqual(first)
    // 不是同一个数组：调用方 sort/push 都改不到缓存
    expect(second).not.toBe(first)

    first.push(999)
    first.sort((a, b) => b - a)
    expect(cycle.getAllCycleLengths()).toEqual([28])
  })

  test('口径不变：超过上限的周期长度不进预测样本', () => {
    // 100 天那一档超过 maxCycleLength，必须被剔除
    const starts = [
      { date: '2021-01-01' },
      { date: '2021-04-11' }, // 100 天后
      { date: '2021-06-01' }, // 与上一个只差 51 天，但下一个起点在未来
      { date: '2021-08-01' }, // 未来日期（今天还是 6 月）
    ]
    // 需要注意顺序：库里的起点是「新的在前」
    const cycle = build(
      [starts[3], starts[2], starts[1], starts[0]],
      '2021-06-10'
    )
    // 08-01 → 06-01 = 61 天（≤99，留下）；06-01 → 04-11 = 51 天（留下）；
    // 04-11 → 01-01 = 100 天（超过上限，剔除）
    expect(cycle.getAllCycleLengths()).toEqual([61, 51])
  })

  test('最大周期长度可以按实例调，缓存跟着这个实例的口径走', () => {
    const starts = [{ date: '2021-02-26' }, { date: '2021-01-29' }]
    const strict = build(starts, '2021-03-05', { maxCycleLength: 20 })
    expect(strict.getAllCycleLengths()).toEqual([])
    const loose = build(starts, '2021-03-05', { maxCycleLength: 40 })
    expect(loose.getAllCycleLengths()).toEqual([28])
  })
})
