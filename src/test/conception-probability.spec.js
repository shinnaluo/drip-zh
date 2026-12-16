import {
  estimateOvulationCycleDay,
  getConceptionProbability,
  getProbabilityLevel,
  getFertilityEstimate,
} from '../lib/conception-probability'

describe('estimateOvulationCycleDay', () => {
  test('keeps a 14 day luteal phase', () => {
    expect(estimateOvulationCycleDay({ meanCycleLength: 28 })).toBe(14)
    expect(estimateOvulationCycleDay({ meanCycleLength: 32 })).toBe(18)
  })

  test('never returns an unrealistically early day', () => {
    expect(estimateOvulationCycleDay({ meanCycleLength: 20 })).toBe(8)
  })

  test('falls back to day 14 without data', () => {
    expect(estimateOvulationCycleDay({})).toBe(14)
  })
})

describe('getConceptionProbability', () => {
  test('peaks on the estimated ovulation day', () => {
    const onOvulation = getConceptionProbability({
      cycleDay: 14,
      ovulationCycleDay: 14,
      ovulationSd: 1,
    })
    const threeDaysBefore = getConceptionProbability({
      cycleDay: 11,
      ovulationCycleDay: 14,
      ovulationSd: 1,
    })

    expect(onOvulation).toBeGreaterThan(threeDaysBefore)
    expect(onOvulation).toBeLessThanOrEqual(0.33)
  })

  test('returns zero very early in the cycle', () => {
    expect(
      getConceptionProbability({ cycleDay: 2, ovulationCycleDay: 14 })
    ).toBe(0)
  })

  test('returns zero long after the fertile window', () => {
    expect(
      getConceptionProbability({ cycleDay: 20, ovulationCycleDay: 14 })
    ).toBe(0)
  })

  test('spreads the window when the cycles are irregular', () => {
    const regular = getConceptionProbability({
      cycleDay: 16,
      ovulationCycleDay: 14,
      ovulationSd: 1,
    })
    const irregular = getConceptionProbability({
      cycleDay: 16,
      ovulationCycleDay: 14,
      ovulationSd: 3,
    })

    expect(irregular).toBeGreaterThan(regular)
  })
})

describe('getProbabilityLevel', () => {
  test('maps probabilities to levels', () => {
    expect(getProbabilityLevel(0.3)).toBe('high')
    expect(getProbabilityLevel(0.15)).toBe('medium')
    expect(getProbabilityLevel(0.02)).toBe('low')
    expect(getProbabilityLevel(0)).toBe('none')
  })
})

describe('getFertilityEstimate', () => {
  const cycleLengths = [24, 39, 56, 42, 20, 25, 24, 42, 30, 25]

  test('returns null when there are not enough cycles', () => {
    expect(getFertilityEstimate([28])).toBeNull()
    expect(getFertilityEstimate([])).toBeNull()
  })

  test('keeps the fertile window inside the cycle', () => {
    const estimate = getFertilityEstimate(cycleLengths)

    expect(estimate.start).toBeGreaterThanOrEqual(4)
    expect(estimate.end).toBeGreaterThan(estimate.start)
  })

  test('widens the window when cycles are irregular', () => {
    const regular = getFertilityEstimate([28, 28, 29, 28, 28, 29])
    const irregular = getFertilityEstimate([20, 56, 24, 42, 25, 39])

    expect(irregular.end - irregular.start).toBeGreaterThan(
      regular.end - regular.start
    )
  })

  test('window matches includesCycleDay', () => {
    const estimate = getFertilityEstimate(cycleLengths)

    expect(estimate.includesCycleDay(estimate.start)).toBe(true)
    expect(estimate.includesCycleDay(estimate.end)).toBe(true)
    expect(estimate.includesCycleDay(estimate.start - 1)).toBe(false)
    expect(estimate.includesCycleDay(null)).toBe(false)
  })
})
