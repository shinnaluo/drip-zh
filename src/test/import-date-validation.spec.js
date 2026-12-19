const fs = require('fs')
const path = require('path')

const {
  isWellFormedIsoDate,
  isValidIsoDate,
} = require('../lib/import-export/is-valid-iso-date')

const readSource = (...segments) =>
  fs.readFileSync(path.join(__dirname, '..', ...segments), 'utf8')

describe('导入时的日期校验', () => {
  it('正常日期通过', () => {
    expect(isValidIsoDate('2026-12-19')).toBe(true)
    expect(isValidIsoDate('2024-02-29')).toBe(true)
    expect(isValidIsoDate('1999-01-01')).toBe(true)
  })

  it('形状对、但这一天不存在的，一律拦下', () => {
    // 这几种都能通过 /^\d{4}-\d{2}-\d{2}$/，写进库就会让首页/日历解析时抛异常
    expect(isWellFormedIsoDate('2026-02-30')).toBe(true)
    expect(isValidIsoDate('2026-02-30')).toBe(false)

    expect(isWellFormedIsoDate('2026-13-01')).toBe(true)
    expect(isValidIsoDate('2026-13-01')).toBe(false)

    expect(isValidIsoDate('2026-00-10')).toBe(false)
    expect(isValidIsoDate('2026-04-31')).toBe(false)
    expect(isValidIsoDate('0000-00-00')).toBe(false)
    // 平年 2 月 29 日也不存在
    expect(isValidIsoDate('2026-02-29')).toBe(false)
  })

  it('格式不对的直接判假，不靠解析器兜底', () => {
    expect(isValidIsoDate('2026/12/19')).toBe(false)
    expect(isValidIsoDate('19.12.2026')).toBe(false)
    expect(isValidIsoDate('2026-12-19T00:00:00')).toBe(false)
    expect(isValidIsoDate('')).toBe(false)
    expect(isValidIsoDate(null)).toBe(false)
    expect(isValidIsoDate(20261219)).toBe(false)
  })
})

describe('导入流程用严格校验，而不是只对正则', () => {
  const source = readSource('lib', 'import-export', 'import-from-csv.js')

  it('assertDatesAreValid 走 isValidIsoDate', () => {
    expect(source).toMatch(
      /import \{ isWellFormedIsoDate, isValidIsoDate \} from '[^']*is-valid-iso-date'/
    )
    expect(source).toContain('if (isValidIsoDate(date)) continue')
    // 以前只剩一句 DATE_PATTERN.test，2 月 30 日能过
    expect(source).not.toContain('DATE_PATTERN')
  })

  it('「这一天不存在」和「格式写错」用不同的文案', () => {
    expect(source).toContain("'impossibleDate'")
    expect(source).toContain("'badDate'")
  })

  it('两条文案都在，且都带上出错的那一行日期', () => {
    const zh = JSON.parse(readSource('i18n', 'zh.json'))
    const bad = zh['sideMenu.settings.data.import.error.badDate']
    const impossible = zh['sideMenu.settings.data.import.error.impossibleDate']

    expect(bad).toContain('{{date}}')
    expect(bad).toContain('YYYY-MM-DD')
    expect(impossible).toContain('{{date}}')
    // 不能沿用「格式不对」的说法，否则用户改不出结果来
    expect(impossible).not.toContain('YYYY-MM-DD')
    expect(impossible).toContain('并不存在')
  })
})
