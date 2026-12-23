import { getCycleLengthStats as cycleInfo } from '../lib/cycle-length'

describe('getCycleLengthStats', () => {
  test('works for a simple odd-numbered array', () => {
    const cycleLengths = [99, 5, 1, 2, 100]
    const result = cycleInfo(cycleLengths)
    const expectedResult = {
      minimum: 1,
      maximum: 100,
      mean: 41.4,
      median: 5,
      stdDeviation: 53.06,
    }
    expect(result).toEqual(expectedResult)
  })

  test('works for a simple even-numbered array', () => {
    const cycleLengths = [4, 1, 15, 2, 20, 5]
    const result = cycleInfo(cycleLengths)
    const expectedResult = {
      minimum: 1,
      maximum: 20,
      mean: 7.83,
      median: 4.5,
      stdDeviation: 7.78,
    }
    expect(result).toEqual(expectedResult)
  })

  test('works for an one-element array', () => {
    const cycleLengths = [42]
    const result = cycleInfo(cycleLengths)
    const expectedResult = {
      minimum: 42,
      maximum: 42,
      mean: 42,
      median: 42,
      stdDeviation: null,
    }
    expect(result).toEqual(expectedResult)
  })
})

describe('works for more realistic examples', () => {
  test('1 day difference between shortest and longest period', () => {
    const cycleLengths = [28, 29, 28, 28, 28, 29, 28, 28, 28, 29, 29, 28]
    const result = cycleInfo(cycleLengths)
    const expectedResult = {
      minimum: 28,
      maximum: 29,
      mean: 28.33,
      median: 28,
      stdDeviation: 0.49,
    }
    expect(result).toEqual(expectedResult)
  })

  test('3 days difference between shortest and longest period', () => {
    const cycleLengths = [28, 29, 28, 28, 27, 30, 28, 27, 28, 28, 29, 27]
    const result = cycleInfo(cycleLengths)
    const expectedResult = {
      minimum: 27,
      maximum: 30,
      mean: 28.08,
      median: 28,
      stdDeviation: 0.9,
    }
    expect(result).toEqual(expectedResult)
  })

  test('8 days difference between shortest and longest period', () => {
    const cycleLengths = [28, 32, 29, 27, 28, 26, 33, 28, 29, 34, 27, 29]
    const result = cycleInfo(cycleLengths)
    const expectedResult = {
      minimum: 26,
      maximum: 34,
      mean: 29.17,
      median: 28.5,
      stdDeviation: 2.52,
    }
    expect(result).toEqual(expectedResult)
  })
})

describe('when args are wrong', () => {
  test('throws when arg object is an empty array', () => {
    const cycleLengths = []
    expect(() => cycleInfo(cycleLengths)).toThrow(Error)
  })

  test('throws when arg object is not in right format', () => {
    const wrongObject = { hello: 'world' }
    expect(() => cycleInfo(wrongObject)).toThrow(Error)
  })

  test('throws when arg array contains a string', () => {
    const wrongElement = [4, 1, 15, '2', 20, 5]
    expect(() => cycleInfo(wrongElement)).toThrow(Error)
  })

  test('throws when arg array contains a NaN', () => {
    const wrongElement = [4, 1, 15, NaN, 20, 5]
    expect(() => cycleInfo(wrongElement)).toThrow(Error)
  })

  // 之前是原地 sort，会把调用方（往往是 getAllCycleLengths 的结果）
  // 的「从新到旧」顺序打乱，之后取 cycleLengths[0] 拿到的是最短周期
  test('does not mutate the input array order', () => {
    const cycleLengths = [24, 39, 56, 42]
    cycleInfo(cycleLengths)

    expect(cycleLengths).toEqual([24, 39, 56, 42])
  })
})

describe('预测样本窗口（CYCLES_FOR_PREDICTION）', () => {
  // 窗口长度以前在 cycle.js / cycle-length.js / conception-probability.js
  // 各写一份 6，改一处另两处不跟着变，预测中心和预测区间就会指向不同样本
  test('预测中心只用最近 6 个周期：第 7 个周期是离群值也不影响中心', () => {
    const {
      getPredictionCycleLength,
      CYCLES_FOR_PREDICTION,
    } = require('../lib/cycle-length')
    expect(CYCLES_FOR_PREDICTION).toBe(6)

    const cycleLengths = [28, 29, 27, 30, 28, 29, 60]
    const withOutlier = getPredictionCycleLength(cycleLengths)
    const withoutOutlier = getPredictionCycleLength(cycleLengths.slice(0, 6))
    expect(withOutlier).toBe(withoutOutlier)
  })

  test('受孕估计与预测中心用同一个窗口', () => {
    const { getFertilityEstimate } = require('../lib/conception-probability')
    const cycleLengths = [28, 29, 27, 30, 28, 29, 60]
    const estimate = getFertilityEstimate(cycleLengths)
    expect(estimate.cycleLength).toBe(
      require('../lib/cycle-length').getPredictionCycleLength(cycleLengths)
    )
  })
})
