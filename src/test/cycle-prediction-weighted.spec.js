import cycleModule from '../lib/cycle'

describe('周期预测（融合上周期 + 分位区间）', () => {
  test('远古的异常长周期不会把预测中心拖后', () => {
    // 最近 6 个周期都在 27~28 天，更早两个是 40 天
    const dates = [
      '2018-08-01',
      '2018-07-05',
      '2018-06-08',
      '2018-05-11',
      '2018-04-13',
      '2018-03-16',
      '2018-02-04',
      '2017-12-26',
    ]
    const cycleDaysSortedByDate = dates.map((date) => ({
      date,
      bleeding: { value: 2 },
    }))

    const { getPredictedMenses } = cycleModule({
      cycleDaysSortedByDate,
      cycleStartsSortedByDate: cycleDaysSortedByDate,
      todayDate: '2018-08-02',
    })

    const result = getPredictedMenses()

    // 中心：0.5*27 + 0.5*近 6 均值 ≈ 28 → 08-29（若按全部周期平均 31 天会到 09-01）
    // 区间：近 6 个的 5%–95% 分位 → 27~37 天，即相对中心 -1 / +9
    expect(result[0]).toEqual([
      '2018-08-28',
      '2018-08-29',
      '2018-08-30',
      '2018-08-31',
      '2018-09-01',
      '2018-09-02',
      '2018-09-03',
      '2018-09-04',
      '2018-09-05',
      '2018-09-06',
      '2018-09-07',
    ])
  })

  test('周期稳定时窗口保持狭窄（±1）', () => {
    // 6 个周期全是 28 天，分位区间退化成一个点，保底 ±1
    const dates = [
      '2018-08-01',
      '2018-07-04',
      '2018-06-06',
      '2018-05-09',
      '2018-04-11',
      '2018-03-14',
      '2018-02-14',
    ]
    const cycleDaysSortedByDate = dates.map((date) => ({
      date,
      bleeding: { value: 2 },
    }))
    const { getPredictedMenses } = cycleModule({
      cycleDaysSortedByDate,
      cycleStartsSortedByDate: cycleDaysSortedByDate,
      todayDate: '2018-08-02',
    })
    expect(getPredictedMenses()[0]).toEqual([
      '2018-08-28',
      '2018-08-29',
      '2018-08-30',
    ])
  })

  test('长周期（用户确认没有漏记）照常参与预测', () => {
    // 一个 56 天的真实长周期 + 五个 27~28 天：不做「漏记」剔除，
    // 长周期只通过分位区间体现，不会把中心拉走
    const dates = [
      '2018-08-01',
      '2018-07-04',
      '2018-06-06',
      '2018-05-09',
      '2018-03-14',
      '2018-02-14',
      '2018-01-17',
    ]
    const cycleDaysSortedByDate = dates.map((date) => ({
      date,
      bleeding: { value: 2 },
    }))
    const { getPredictedMenses } = cycleModule({
      cycleDaysSortedByDate,
      cycleStartsSortedByDate: cycleDaysSortedByDate,
      todayDate: '2018-08-02',
    })
    const predicted = getPredictedMenses()[0]
    // 中心仍在 08-29 附近，但区间向上延伸到长周期那侧
    expect(predicted).toContain('2018-08-29')
    expect(predicted[predicted.length - 1] >= '2018-09-08').toBe(true)
  })

  test('来潮概率随时在区间内单调不减', () => {
    const dates = [
      '2018-08-01',
      '2018-07-05',
      '2018-06-08',
      '2018-05-11',
      '2018-04-13',
      '2018-03-16',
      '2018-02-04',
    ]
    const cycleDaysSortedByDate = dates.map((date) => ({
      date,
      bleeding: { value: 2 },
    }))
    const { getProbabilityOfStartWithin } = cycleModule({
      cycleDaysSortedByDate,
      cycleStartsSortedByDate: cycleDaysSortedByDate,
      todayDate: '2018-08-08',
    })
    const within3 = getProbabilityOfStartWithin(3)
    const within7 = getProbabilityOfStartWithin(7)
    expect(within3 === null || within7 === null).toBe(false)
    expect(within7).toBeGreaterThanOrEqual(within3)
    expect(within7).toBeLessThanOrEqual(1)
  })

  test('历史跨度很大时区间放宽到 ±18，不再被 ±12 截断', () => {
    // 真实数据里出现过 20 天和 56 天并存，跨度 36 天。
    // 以前按 ±12 截断，长尾直接被裁掉，名义 90% 的区间实际只盖住 73%。
    const lengths = [56, 20, 54, 24, 39, 25]
    let cursor = new Date('2018-08-01')
    const dates = [cursor.toISOString().slice(0, 10)]
    for (let i = 0; i < lengths.length; i++) {
      cursor = new Date(cursor.getTime() - lengths[i] * 86400000)
      dates.push(cursor.toISOString().slice(0, 10))
    }
    const cycleDaysSortedByDate = dates.map((date) => ({
      date,
      bleeding: { value: 2 },
    }))

    const { getPredictedMenses } = cycleModule({
      cycleDaysSortedByDate,
      cycleStartsSortedByDate: cycleDaysSortedByDate,
      todayDate: '2018-08-02',
    })
    const window = getPredictedMenses()[0]

    // 中心 = 0.5*56 + 0.5*36.3 ≈ 46 天 → 2018-09-16
    // 5% 分位 24.25 天（相对中心 -22）被上限截到 -18 → 08-29
    // 95% 分位 55.5 天（相对中心 +10）→ 09-26
    // 旧上限 12 时这个窗口只到 09-04 就断，长尾整段丢掉
    expect(window[0]).toBe('2018-08-29')
    expect(window[window.length - 1]).toBe('2018-09-26')
    expect(window.length).toBe(29)
  })
})
