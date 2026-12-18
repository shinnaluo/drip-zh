import { describeStandardDeviation } from '../components/helpers/standard-deviation'

const formatDecimal = (number, decimals) => number.toFixed(decimals)

describe('describeStandardDeviation', () => {
  test('算不出来时显示破折号、不带正负号', () => {
    expect(describeStandardDeviation(null, formatDecimal)).toEqual({
      value: '—',
      valuePrefix: undefined,
    })
  })

  test('标准差为 0 时显示 ±0.0，而不是破折号', () => {
    expect(describeStandardDeviation(0, formatDecimal)).toEqual({
      value: '0.0',
      valuePrefix: '±',
    })
  })

  test('正常值保留一位小数并带正负号', () => {
    expect(describeStandardDeviation(11.11, formatDecimal)).toEqual({
      value: '11.1',
      valuePrefix: '±',
    })
  })
})
