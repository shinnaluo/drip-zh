const fs = require('fs')
const path = require('path')

const {
  isIrregularCycleLength,
  IRREGULAR_CYCLE_MIN_DAYS,
  IRREGULAR_CYCLE_MAX_DAYS,
} = require('../lib/cycle-length')

const readSource = (...segments) =>
  fs.readFileSync(path.join(__dirname, '..', ...segments), 'utf8')

describe('「不规律周期」的 21–35 天阈值只有一份', () => {
  it('区间内（含两端）不算不规律', () => {
    expect(isIrregularCycleLength(21)).toBe(false)
    expect(isIrregularCycleLength(28)).toBe(false)
    expect(isIrregularCycleLength(35)).toBe(false)
  })

  it('两端之外才算', () => {
    expect(isIrregularCycleLength(20)).toBe(true)
    expect(isIrregularCycleLength(36)).toBe(true)
    // 用户真实数据里既有 20 也有 56
    expect(isIrregularCycleLength(56)).toBe(true)
  })

  it('不是数字的（缺失/占位符）不进计数', () => {
    expect(isIrregularCycleLength('—')).toBe(false)
    expect(isIrregularCycleLength(null)).toBe(false)
    expect(isIrregularCycleLength(undefined)).toBe(false)
    expect(isIrregularCycleLength(NaN)).toBe(false)
  })

  it('常量就是 21 / 35', () => {
    expect(IRREGULAR_CYCLE_MIN_DAYS).toBe(21)
    expect(IRREGULAR_CYCLE_MAX_DAYS).toBe(35)
  })
})

describe('统计页与分享摘要共用这同一份阈值', () => {
  it('统计页不再自己写 < 21 / > 35', () => {
    const source = readSource('components', 'stats', 'index.js')

    expect(source).toMatch(
      /import \{[\s\S]*isIrregularCycleLength[\s\S]*\} from '[^']*cycle-length'/
    )
    expect(source).toContain('cycleLengths.filter(isIrregularCycleLength)')
    expect(source).not.toMatch(/length < 21/)
    expect(source).not.toMatch(/length > 35/)
  })

  it('分享摘要的解释文字用同一组数字，而不是另抄一遍', () => {
    const source = readSource('components', 'stats', 'share-summary.js')

    expect(source).toContain('min: summary.irregularMin')
    expect(source).toContain('max: summary.irregularMax')
  })

  it('文案里改成了插值，改阈值不用再回来改中文', () => {
    const zh = JSON.parse(readSource('i18n', 'zh.json'))
    const text = zh['stats.share.irregular']

    expect(text).toContain('{{count}}')
    expect(text).toContain('{{min}}')
    expect(text).toContain('{{max}}')
    expect(text).not.toContain('21')
    expect(text).not.toContain('35')
  })
})

describe('改密码按钮的 disabled 不再是永远为假的死状态', () => {
  const source = readSource('components', 'settings', 'password', 'update.js')

  it('没有 currentPassword 这个从不赋值的状态', () => {
    expect(source).not.toContain('currentPassword')
    expect(source).not.toContain('isPasswordSet')
  })

  it('按钮仍然通栏、仍然能点', () => {
    expect(source).toContain('<Button block onPress={startChangingPassword}>')
  })
})
