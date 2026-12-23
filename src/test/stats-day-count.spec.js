import { dayCountText } from '../components/helpers/stats'

// 「查看周期详情」里那两列天数。距上次经期超过 99 天时
// getStats()[0].cycleLength 是 null（已经算不出「第几天」），
// 以前直接把 null 交给 t('shared.day', { count: null })，
// 那一格会印出「null 天」或者只剩一个「天」。
const t = (key, options) => `${options.count}天(${key})`

describe('dayCountText', () => {
  test('正常天数走文案，count 原样传进去', () => {
    expect(dayCountText(28, t)).toBe('28天(shared.day)')
    expect(dayCountText(1, t)).toBe('1天(shared.day)')
  })

  test('没有天数时印破折号，不把 null 当数字', () => {
    expect(dayCountText(null, t)).toBe('—')
    expect(dayCountText(undefined, t)).toBe('—')
    expect(dayCountText(0, t)).toBe('—')
    expect(dayCountText(-3, t)).toBe('—')
    expect(dayCountText('28', t)).toBe('—')
    expect(dayCountText(NaN, t)).toBe('—')
  })

  test('有天数时不额外查文案（没有天数才不出翻译调用）', () => {
    const calls = []
    const spy = (key, options) => {
      calls.push([key, options])
      return 'x'
    }
    dayCountText(null, spy)
    expect(calls).toHaveLength(0)
    dayCountText(7, spy)
    expect(calls).toHaveLength(1)
  })
})
