/**
 * NFP (natural family planning) rule engine.
 *
 * Implements the deterministic interpretation rules of the symptothermal
 * method, following the German S2k guideline (AWMF 015-095, "Sensiplan")
 * for the temperature rise and the peak-day rule for cervical mucus.
 *
 * All functions are pure so they can be unit tested and reused both by the
 * home screen (display) and by the sympto adapter (status calculation).
 */

// third higher reading has to be at least this far above the cover line
export const TEMPERATURE_RISE_THRESHOLD = 0.2
// number of consecutive higher readings that confirm the rise
export const REQUIRED_HIGH_READINGS = 3
// the rise is evaluated against the six preceding readings
export const PRECEDING_READINGS = 6
// days after the peak day that still count as fertile
export const DAYS_AFTER_PEAK = 3
// beginner rule: first five days of a cycle may be infertile
export const BEGINNER_INFERTILE_DAYS = 5
// after 12 documented cycles the minus-8 rule may be applied
export const CYCLES_FOR_MINUS_8_RULE = 12
export const MINUS_8_OFFSET = 8

const EPSILON = 1e-9

const isNumber = (value) => typeof value === 'number' && !Number.isNaN(value)

/**
 * Detect the temperature rise of a cycle.
 *
 * Rule "3 over 6": find the first reading that is higher than all six
 * preceding readings, draw the cover line at the highest of those six and
 * require three consecutive readings above it, the third one at least
 * 0.2 °C above the cover line.
 *
 * Exception 1: if the third higher reading is less than 0.2 °C above the
 * cover line, a fourth reading above the cover line confirms the rise.
 * Exception 2: if exactly one reading among the higher ones falls on or
 * below the cover line it is disregarded and one more reading is taken.
 *
 * @param {(number|null)[]} temperatures ascending by date, null for missing days
 * @returns {{shiftIndex: number, coverline: number, confirmedAt: number, exception: string|null}|null}
 */
export function detectTemperatureShift(temperatures) {
  if (!Array.isArray(temperatures)) return null
  const amount = temperatures.length

  for (let i = PRECEDING_READINGS; i < amount; i++) {
    const preceding = temperatures.slice(i - PRECEDING_READINGS, i)
    if (preceding.some((value) => !isNumber(value))) continue

    const coverline = Math.max(...preceding)
    if (!(temperatures[i] > coverline)) continue

    const confirmation = confirmRise(temperatures, i, coverline)
    if (confirmation) {
      return { shiftIndex: i, coverline, ...confirmation }
    }
  }

  return null
}

function confirmRise(temperatures, startIndex, coverline) {
  const threshold = coverline + TEMPERATURE_RISE_THRESHOLD - EPSILON
  const higher = []
  let ignoredLowReading = false

  for (
    let i = startIndex;
    i < temperatures.length && higher.length < REQUIRED_HIGH_READINGS;
    i++
  ) {
    const value = temperatures[i]
    if (!isNumber(value)) return null

    if (value > coverline) {
      higher.push({ index: i, value })
    } else if (!ignoredLowReading) {
      ignoredLowReading = true
    } else {
      return null
    }
  }

  if (higher.length < REQUIRED_HIGH_READINGS) return null

  const third = higher[REQUIRED_HIGH_READINGS - 1]
  const exception = ignoredLowReading ? 'ignored-low-reading' : null

  if (third.value >= threshold) {
    return { confirmedAt: third.index, exception }
  }

  // exception 1: wait for a fourth reading, it only has to stay above the line
  const fourth = temperatures[third.index + 1]
  if (isNumber(fourth) && fourth > coverline) {
    return { confirmedAt: third.index + 1, exception: 'fourth-reading' }
  }

  return null
}

/**
 * Peak day = last day of fertile-type cervical mucus.
 *
 * @param {(number|null)[]} mucusQualities ascending by date (0 = none, higher = more fertile)
 * @returns {{peakIndex: number, infertileFromIndex: number}|null}
 */
export function getPeakDay(mucusQualities) {
  if (!Array.isArray(mucusQualities) || mucusQualities.length === 0) return null

  let peakIndex = -1
  let peakQuality = 0

  mucusQualities.forEach((quality, index) => {
    if (isNumber(quality) && quality > peakQuality) {
      peakQuality = quality
      peakIndex = index
    } else if (
      isNumber(quality) &&
      quality === peakQuality &&
      quality > 0 &&
      index > peakIndex
    ) {
      // same quality as the peak: the count starts over
      peakIndex = index
    }
  })

  if (peakIndex < 0) return null

  return {
    peakIndex,
    infertileFromIndex: peakIndex + DAYS_AFTER_PEAK,
  }
}

/**
 * First infertile day at the beginning of a cycle.
 *
 * Beginners: the first five days, only if the previous cycle had a confirmed
 * temperature rise.
 * After twelve documented cycles: earliest first-high-temperature minus eight
 * days, or as a fallback shortest cycle minus twenty.
 *
 * @param {{firstHighCycleDays: number[], cycleLengths: number[]}} history
 * @returns {{lastInfertileCycleDay: number, rule: string}}
 */
export function getPreOvulatoryRule(history = {}) {
  const firstHighCycleDays = (history.firstHighCycleDays || []).filter(isNumber)
  const cycleLengths = (history.cycleLengths || []).filter(isNumber)

  if (cycleLengths.length >= CYCLES_FOR_MINUS_8_RULE) {
    if (firstHighCycleDays.length) {
      const earliest = Math.min(...firstHighCycleDays)
      return {
        lastInfertileCycleDay: Math.max(earliest - MINUS_8_OFFSET, 0),
        rule: 'minus-8',
      }
    }
    if (cycleLengths.length) {
      return {
        lastInfertileCycleDay: Math.max(Math.min(...cycleLengths) - 20, 0),
        rule: 'shortest-cycle-minus-20',
      }
    }
  }

  return {
    lastInfertileCycleDay: BEGINNER_INFERTILE_DAYS,
    rule: 'first-five-days',
  }
}

/**
 * Combine the temperature and the mucus evaluation into the day fertility
 * has to be considered over.
 *
 * @param {{temperature: object|null, peak: object|null, cycleLength: number}} evaluation
 * @returns {{infertileFromIndex: number|null, reason: string}}
 */
export function getEndOfFertilePhase({ temperature, peak, cycleLength }) {
  const candidates = []
  if (temperature) candidates.push(temperature.confirmedAt)
  if (peak) candidates.push(peak.infertileFromIndex)

  if (!candidates.length) {
    return { infertileFromIndex: null, reason: 'not-yet-determined' }
  }

  // safety first: take the later of both evaluations
  const index = Math.max(...candidates)
  const reason =
    candidates.length === 2
      ? 'temperature-and-mucus'
      : temperature
      ? 'temperature-only'
      : 'mucus-only'

  if (isNumber(cycleLength) && index > cycleLength) {
    return { infertileFromIndex: null, reason: 'inconsistent-data' }
  }

  return { infertileFromIndex: index, reason }
}
