import {
  contrastRatio,
  pickReadableTextColor,
  relativeLuminance,
} from '../components/helpers/contrast'

// 日历经期格子的底色是固定色阶，数字颜色以前一律白字：
// 最浅两档几乎看不清，这里按真实对比度选前景色。
const WHITE = '#FFFFFF'
const INK = '#211C2B'
const SHADES = ['#F7B9C8', '#EF83A0', '#E4567E', '#C93C63']

describe('contrast helpers', () => {
  test('相对亮度：黑白两端', () => {
    expect(relativeLuminance('#000000')).toBe(0)
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1, 5)
  })

  test('对比度对称且黑白为 21:1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1)
    expect(contrastRatio('#EF83A0', WHITE)).toBeCloseTo(
      contrastRatio(WHITE, '#EF83A0'),
      6
    )
  })

  test('最浅两档选深字，最深一档选白字', () => {
    expect(pickReadableTextColor(SHADES[0], WHITE, INK)).toBe(INK)
    expect(pickReadableTextColor(SHADES[1], WHITE, INK)).toBe(INK)
    expect(pickReadableTextColor(SHADES[2], WHITE, INK)).toBe(INK)
    expect(pickReadableTextColor(SHADES[3], WHITE, INK)).toBe(WHITE)
  })

  test('非法色值不抛错', () => {
    expect(relativeLuminance('nope')).toBe(0)
    expect(relativeLuminance(undefined)).toBe(0)
  })
})
