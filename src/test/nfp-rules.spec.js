import {
  detectTemperatureShift,
  getEndOfFertilePhase,
  getPeakDay,
  getPreOvulatoryRule,
} from '../lib/nfp-rules'

describe('detectTemperatureShift', () => {
  test('confirms a clean rise with the third higher reading', () => {
    const temperatures = [
      36.4, 36.42, 36.38, 36.41, 36.39, 36.43, 36.62, 36.66, 36.71,
    ]
    const shift = detectTemperatureShift(temperatures)

    expect(shift).not.toBeNull()
    expect(shift.shiftIndex).toBe(6)
    expect(shift.coverline).toBeCloseTo(36.43, 2)
    expect(shift.confirmedAt).toBe(8)
  })

  test('returns null while the third reading is missing', () => {
    const temperatures = [36.4, 36.42, 36.38, 36.41, 36.39, 36.43, 36.62, 36.66]
    expect(detectTemperatureShift(temperatures)).toBeNull()
  })

  test('needs a fourth reading when the third is too close to the cover line', () => {
    const temperatures = [
      36.4, 36.42, 36.38, 36.41, 36.39, 36.43, 36.64, 36.66, 36.55, 36.7,
    ]
    const shift = detectTemperatureShift(temperatures)

    expect(shift).not.toBeNull()
    expect(shift.confirmedAt).toBe(9)
    expect(shift.exception).toBe('fourth-reading')
  })

  test('ignores a single reading falling back to the cover line', () => {
    const temperatures = [
      36.4, 36.42, 36.38, 36.41, 36.39, 36.43, 36.64, 36.43, 36.68, 36.72,
    ]
    const shift = detectTemperatureShift(temperatures)

    expect(shift).not.toBeNull()
    expect(shift.confirmedAt).toBe(9)
    expect(shift.exception).toBe('ignored-low-reading')
  })

  test('ignores a window containing a gap', () => {
    const temperatures = [
      36.4,
      null,
      36.38,
      36.41,
      36.39,
      36.43,
      36.62,
      36.66,
      36.71,
    ]
    expect(detectTemperatureShift(temperatures)).toBeNull()
  })
})

describe('getPeakDay', () => {
  test('takes the last day of the best mucus quality', () => {
    const peak = getPeakDay([0, 1, 3, 3, 2, 0])
    expect(peak.peakIndex).toBe(3)
    expect(peak.infertileFromIndex).toBe(6)
  })

  test('returns null without fertile mucus', () => {
    expect(getPeakDay([0, 0, 0])).toBeNull()
  })
})

describe('getPreOvulatoryRule', () => {
  test('stays with the first five days for beginners', () => {
    expect(getPreOvulatoryRule({ cycleLengths: [28, 29, 27] })).toEqual({
      lastInfertileCycleDay: 5,
      rule: 'first-five-days',
    })
  })

  test('applies minus 8 after twelve documented cycles', () => {
    const history = {
      cycleLengths: new Array(12).fill(28),
      firstHighCycleDays: [17, 16, 18],
    }
    expect(getPreOvulatoryRule(history)).toEqual({
      lastInfertileCycleDay: 8,
      rule: 'minus-8',
    })
  })
})

describe('getEndOfFertilePhase', () => {
  test('takes the later of both evaluations', () => {
    const result = getEndOfFertilePhase({
      temperature: { confirmedAt: 18 },
      peak: { infertileFromIndex: 17 },
      cycleLength: 29,
    })
    expect(result.infertileFromIndex).toBe(18)
    expect(result.reason).toBe('temperature-and-mucus')
  })

  test('returns null when nothing is evaluated yet', () => {
    expect(
      getEndOfFertilePhase({ temperature: null, peak: null, cycleLength: 28 })
    ).toEqual({ infertileFromIndex: null, reason: 'not-yet-determined' })
  })
})
