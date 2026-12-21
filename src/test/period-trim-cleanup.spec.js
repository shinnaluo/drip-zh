import fs from 'fs'
import path from 'path'

// 「提前结束经期」和「撤销来月经了」都会把补出来的几天出血清掉。
// 这两条路以前只清出血、不清 isCycleStart 也不清空行，于是会留下
// 「没有出血却算周期起点」的幽灵起点（统计的周期次数/长度、预测都被带偏），
// 以及只有日期的空行（统计的记录天数、导出的空行、备份条数都多算）。
// Realm 在 jest 里起不来，这里直接守源码里的这两条不变量。
const source = fs.readFileSync(
  path.join(__dirname, '..', 'db', 'index.js'),
  'utf8'
)

const sliceOf = (startMarker, endMarker) => {
  const start = source.indexOf(startMarker)
  expect(start).toBeGreaterThan(-1)
  const end = source.indexOf(endMarker, start)
  expect(end).toBeGreaterThan(start)
  return source.slice(start, end)
}

describe('经期修剪路径的清理口径', () => {
  it('撤销「来月经了」清出血时一并撤销周期起点标记', () => {
    const clearAutoFilled = sliceOf(
      'export function clearAutoFilledPeriod(',
      '// 清除某天的某类记录'
    )
    expect(clearAutoFilled).toContain('day.isCycleStart = false')
    expect(clearAutoFilled).toContain('day.bleeding = null')
    expect(clearAutoFilled).toContain('toClear.forEach(pruneDayIfEmpty)')
  })

  it('「提前结束」清完出血后也清掉留下的空行', () => {
    const endPeriod = sliceOf(
      'export function endPeriodOn(',
      'export function clearAutoFilledPeriod('
    )
    expect(endPeriod).toContain('toClear.forEach(pruneDayIfEmpty)')
  })

  it('清空行用的是统一口径（非起点 + 一个记录都没有）', () => {
    const prune = sliceOf(
      'function pruneDayIfEmpty(',
      'export function saveSymptom('
    )
    expect(prune).toContain('isDeletableEmptyDay(day)')
  })
})
