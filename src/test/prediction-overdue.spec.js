import cycleModule from '../lib/cycle'

// 7 个周期，每个正好 28 天，最新一次经期起点 2026-03-01
const STARTS = [
  '2026-03-01',
  '2026-02-01',
  '2026-01-04',
  '2025-12-07',
  '2025-11-09',
  '2025-10-12',
  '2025-09-14',
]

function build(todayDate) {
  const cycleDaysSortedByDate = STARTS.map((date) => ({
    date,
    bleeding: { value: 2 },
  }))
  return cycleModule({
    cycleDaysSortedByDate,
    cycleStartsSortedByDate: cycleDaysSortedByDate,
    todayDate,
  })
}

describe('预测窗口不画到过去', () => {
  test('本周期正常（今天还没到预测日）时仍然是 3 个窗口，中心按 28 天步进', () => {
    const { getPredictionWindows } = build('2026-03-05')
    const windows = getPredictionWindows()
    expect(windows).toHaveLength(3)
    expect(windows[0].center).toBe('2026-03-29')
    expect(windows[1].center).toBe('2026-04-26')
    expect(windows[2].center).toBe('2026-05-24')
  })

  test('本周期已经超期 60 天：跳过落在过去的窗口，仍然给出 3 个未来窗口', () => {
    // 旧实现遇到第一个空窗口就 break，于是超期直接等于「完全没有预测」；
    // 断档超过 maxCycleLength（99 天）时更是把整段预测画到几个月前
    const today = '2026-04-30'
    const { getPredictionWindows } = build(today)
    const windows = getPredictionWindows()
    expect(windows).toHaveLength(3)
    expect(windows[0].center).toBe('2026-05-24')
    expect(windows[1].center).toBe('2026-06-21')
    expect(windows[2].center).toBe('2026-07-19')
    windows.forEach((window) => {
      window.dates.forEach((date) => {
        // 每一条都比今天晚：日历上不会再出现过去的预测格
        expect(date > today).toBe(true)
      })
    })
  })

  test('超期不到 maxCycleLength 但已经错过前两个窗口，第三个窗口仍然保留', () => {
    // 45 天：第一个窗口（03-28~03-30）整段过去，第二个窗口后半段是未来
    const { getPredictionWindows } = build('2026-04-15')
    const windows = getPredictionWindows()
    expect(windows).toHaveLength(3)
    expect(windows[0].center).toBe('2026-04-26')
    expect(windows[0].dates).toEqual(['2026-04-25', '2026-04-26', '2026-04-27'])
  })

  test('距上次经期超过 maxCycleLength（记录断档）时不给预测，也不画过去', () => {
    const { getPredictionWindows, getPredictedMenses } = build('2026-06-29')
    // 120 天 > 99：这是断档，不是长周期，从 4 个月前的起点往后推没有意义
    expect(getPredictionWindows()).toEqual([])
    expect(getPredictedMenses()).toEqual([])
  })
})
