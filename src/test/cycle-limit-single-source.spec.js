const fs = require('fs')
const path = require('path')

const {
  DEFAULT_MAX_CYCLE_LENGTH,
  CYCLES_FOR_PREDICTION,
} = require('../lib/cycle-length')
const { MAX_SCAN_CYCLE_DAY } = require('../lib/temperature-insights')

// 「一个周期最多算到第几天」现在也只该有一个来源。
// 以前 cycle.js 的 maxCycleLength 与 temperature-insights.js 的 MAX_SCAN_CYCLE_DAY
// 各写一个 99：改了周期那侧，首页体温摘要还按 99 扫，把已经不认的日期
// 继续算进「本周期被跳过的天数」，两个页面就会互相打架。
const source = (...segments) =>
  fs.readFileSync(path.join(__dirname, '..', ...segments), 'utf8')

describe('周期天数上限只有一份 99', () => {
  test('常量值本身没漂', () => {
    expect(DEFAULT_MAX_CYCLE_LENGTH).toBe(99)
    // 6 与 99 是两件事，不要顺手合并成一个
    expect(CYCLES_FOR_PREDICTION).toBe(6)
  })

  test('体温摘要直接用这一份，不再自己写 99', () => {
    expect(MAX_SCAN_CYCLE_DAY).toBe(DEFAULT_MAX_CYCLE_LENGTH)
    const insights = source('lib/temperature-insights.js')
    expect(insights).toContain('MAX_SCAN_CYCLE_DAY = DEFAULT_MAX_CYCLE_LENGTH')
    expect(insights).not.toContain('MAX_SCAN_CYCLE_DAY = 99')
  })

  test('cycle.js 的默认值也走这一份', () => {
    const cycle = source('lib/cycle.js')
    expect(cycle).toContain('maxCycleLength = DEFAULT_MAX_CYCLE_LENGTH')
    expect(cycle).toContain(
      'maxCycleLength = opts.maxCycleLength || DEFAULT_MAX_CYCLE_LENGTH'
    )
    // 裸 99 一个都不许留：以后要调这个上限，只想改一处
    expect(cycle).not.toMatch(/maxCycleLength = 99\b/)
    expect(cycle).not.toMatch(/opts\.maxCycleLength \|\| 99\b/)
  })

  test('定义落在 cycle-length.js 里，和 6 那个窗口常量放在一起', () => {
    const constants = source('lib/cycle-length.js')
    expect(constants).toContain('export const DEFAULT_MAX_CYCLE_LENGTH = 99')
    expect(constants).toContain('export const CYCLES_FOR_PREDICTION = 6')
  })
})
