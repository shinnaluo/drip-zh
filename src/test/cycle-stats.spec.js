import cycleModule from '../lib/cycle'

// getStats 的两件事：① 每个已走完周期的长度（相邻起点相减）；
// ② 每个周期起点那一段经期有多少天。
// 以前 ② 是「每个起点各扫一遍整张出血表」，数据一多就是 O(周期数 × 出血天数)。
// 现在改成一次建索引，这张表本身也按实例缓存。这里用固定的手写数据把
// 合并口径（间隔 ≤2 天算同一段、被排除的出血日跳过）逐项锁住，
// 保证「算得快」没有顺手改掉任何一个数字。

const day = (date, value, isCycleStart = false, exclude = false) => ({
  date,
  bleeding: { value, exclude },
  isCycleStart,
})

const build = (bleedingDaysSortedByDate, cycleStartsSortedByDate, todayDate) =>
  cycleModule({
    bleedingDaysSortedByDate,
    cycleStartsSortedByDate,
    cycleDaysSortedByDate: [],
    todayDate,
  })

describe('getStats', () => {
  test('相邻起点相减算周期长度，本周期长度等于今天是第几天', () => {
    const starts = [
      { date: '2021-02-26' },
      { date: '2021-01-29' },
      { date: '2021-01-01' },
    ]
    const cycle = build([], starts, '2021-03-05')
    const stats = cycle.getStats()

    expect(stats).toHaveLength(3)
    expect(stats[0].date).toBe('2021-02-26')
    // 2021-02-26 到 2021-03-05 是 7 天，今天是本周期第 8 天
    expect(stats[0].cycleLength).toBe(8)
    expect(stats[1].cycleLength).toBe(28)
    expect(stats[2].cycleLength).toBe(28)
  })

  test('间隔 ≤2 天的出血日并进同一段，3 天以上的断开另算', () => {
    // 与 db 一致：新的在前
    const bleeding = [
      day('2021-01-31', 2),
      day('2021-01-29', 2, true),
      day('2021-01-06', 1),
      day('2021-01-03', 2),
      day('2021-01-02', 2),
      day('2021-01-01', 2, true),
    ]
    const starts = [{ date: '2021-01-29' }, { date: '2021-01-01' }]
    const stats = build(bleeding, starts, '2021-02-10').getStats()

    // 01-29 当天 + 01-31（中间空一天，阈值 01-31 内）→ 2 天
    expect(stats[0].bleedingLength).toBe(2)
    // 01-01 当天 + 01-02 + 01-03；01-06 距 01-03 已超过 2 天阈值，不算进来
    expect(stats[1].bleedingLength).toBe(3)
  })

  test('被排除的出血日既不算天数，也不参与打断链条', () => {
    const bleeding = [
      day('2021-01-03', 2),
      day('2021-01-02', 2, false, true),
      day('2021-01-01', 2, true),
    ]
    const starts = [{ date: '2021-01-01' }]
    const stats = build(bleeding, starts, '2021-01-20').getStats()

    // 01-02 被排除：既不计入天数，也不会因为它在中间就断开 01-01 → 01-03
    expect(stats[0].bleedingLength).toBe(2)
  })

  test('出血日跨到下一个周期起点时，仍按原口径并进上一段', () => {
    // 只有导入/手工标记才做得出这种数据：下一个起点与上一段末尾只隔 2 天。
    // 这里刻意锁住「与 getMensesDaysRightAfter 一致」的旧口径，
    // 免得把性能优化顺带改成新的统计口径。
    const bleeding = [
      day('2021-03-05', 2),
      day('2021-03-04', 2, true),
      day('2021-03-02', 2),
      day('2021-03-01', 2, true),
    ]
    const starts = [{ date: '2021-03-04' }, { date: '2021-03-01' }]
    const stats = build(bleeding, starts, '2021-03-20').getStats()

    // 03-01 当天 + 03-02 + 03-04 + 03-05 = 4 天：
    // 后两天的出血其实属于下一个周期，旧口径照样并进来
    expect(stats[1].bleedingLength).toBe(4)
  })

  test('缓存出来的对象是副本，调用方改它不会污染下一次统计', () => {
    const bleeding = [day('2021-01-02', 2), day('2021-01-01', 2, true)]
    const starts = [{ date: '2021-01-01' }]
    const cycle = build(bleeding, starts, '2021-01-20')

    const first = cycle.getStats()
    first[0].bleedingLength = 999
    first[0].cycleLength = 999

    const second = cycle.getStats()
    expect(second[0].bleedingLength).toBe(2)
    expect(second[0].cycleLength).toBe(20)
  })

  test('断档超过 99 天时本周期长度是 null，不是 99 也不是 0', () => {
    // 距上次起点 139 天：已经算不出「第几天」。getStats 如实给 null，
    // 界面必须自己兜底（stats/period-details-modal 用 dayCountText 印「—」），
    // 不能把 null 直接当数字塞进「N 天」
    const starts = [{ date: '2021-01-01' }]
    const stats = build([], starts, '2021-05-20').getStats()

    expect(stats[0].cycleLength).toBeNull()
    // 经期天数不受这条限制：它只看起点后那一段出血
    expect(stats[0].bleedingLength).toBe(1)
  })

  test('本周期长度跟着今天走，已走完的不动', () => {
    const starts = [{ date: '2021-01-29' }, { date: '2021-01-01' }]
    const early = build([], starts, '2021-02-05').getStats()
    const later = build([], starts, '2021-02-12').getStats()

    expect(early[0].cycleLength).toBe(8)
    expect(later[0].cycleLength).toBe(15)
    expect(early[1].cycleLength).toBe(28)
    expect(later[1].cycleLength).toBe(28)
  })
})
