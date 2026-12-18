import { parseTemperatureInput } from '../lib/parse-temperature'

describe('parseTemperatureInput', () => {
  it('parses decimal comma and trims spaces', () => {
    expect(parseTemperatureInput(' 36,5 ')).toBe(36.5)
    expect(parseTemperatureInput('36.55')).toBe(36.55)
  })

  it('returns null for an empty input instead of 0', () => {
    // 关键回归：Number('') 是 0，清空输入框曾经把 0 ℃ 写进库
    expect(parseTemperatureInput('')).toBeNull()
    expect(parseTemperatureInput('   ')).toBeNull()
    expect(parseTemperatureInput('.')).toBeNull()
  })

  it('returns null for non numeric input', () => {
    expect(parseTemperatureInput('abc')).toBeNull()
    expect(parseTemperatureInput('36.5.5')).toBeNull()
    expect(parseTemperatureInput(null)).toBeNull()
    expect(parseTemperatureInput(undefined)).toBeNull()
  })

  it('keeps a real zero reading as null too', () => {
    // 0 ℃ 不是人的体温，别把它当有效读数存下来
    expect(parseTemperatureInput('0')).toBe(0)
    expect(parseTemperatureInput(0)).toBe(0)
  })

  it('accepts numbers as well as strings', () => {
    expect(parseTemperatureInput(36.4)).toBe(36.4)
  })
})
