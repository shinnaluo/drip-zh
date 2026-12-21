jest.mock('../db', () => ({
  getSchema: () => ({
    CycleDay: {
      date: { type: 'string' },
      isCycleStart: { type: 'bool' },
      note: { type: 'object', objectType: 'Note', optional: true },
    },
    Note: { value: 'string' },
  }),
}))

import transformToCsv from '../lib/import-export/export-to-csv'
import {
  hasRecordedSymptom,
  isDeletableEmptyDay,
  RECORDED_FIELDS,
} from '../lib/empty-cycle-day'

const emptyDay = () => ({ date: '2026-12-18', isCycleStart: false })

describe('hasRecordedSymptom', () => {
  it('只有日期的空行不算记录过', () => {
    expect(hasRecordedSymptom(emptyDay())).toBe(false)
  })

  it('任何一项症状有值就算记录过', () => {
    RECORDED_FIELDS.forEach((field) => {
      const day = emptyDay()
      day[field] = { value: 1 }
      expect(hasRecordedSymptom(day)).toBe(true)
    })
  })

  it('数值 0 也是真记录（体温 0、经量 0 不是「没记」）', () => {
    const day = emptyDay()
    day.temperature = { value: 0 }
    expect(hasRecordedSymptom(day)).toBe(true)
    const other = emptyDay()
    other.bleeding = { value: 0 }
    expect(hasRecordedSymptom(other)).toBe(true)
  })

  it('没传对象时返回 false', () => {
    expect(hasRecordedSymptom(null)).toBe(false)
    expect(hasRecordedSymptom(undefined)).toBe(false)
  })
})

describe('isDeletableEmptyDay', () => {
  it('一个记录都没有、又不是起点，可以整行删掉', () => {
    expect(isDeletableEmptyDay(emptyDay())).toBe(true)
  })

  it('周期起点不删：它是算周期长度和预测的锚点', () => {
    const day = { ...emptyDay(), isCycleStart: true }
    expect(isDeletableEmptyDay(day)).toBe(false)
  })

  it('还有记录的日子不删', () => {
    const day = { ...emptyDay(), note: { value: '下周三复查' } }
    expect(isDeletableEmptyDay(day)).toBe(false)
  })

  it('没传对象时返回 false（不能对 undefined 下手）', () => {
    expect(isDeletableEmptyDay(undefined)).toBe(false)
  })
})

describe('导出时跳过空行', () => {
  it('只有日期的空行不进 CSV，真记录照常导出', () => {
    const csv = transformToCsv([
      { date: '2026-12-17', isCycleStart: false },
      { date: '2026-12-18', isCycleStart: false, note: { value: '头疼' } },
    ])
    const lines = csv.split('\n')
    expect(lines).toHaveLength(2)
    expect(lines[0].startsWith('date,')).toBe(true)
    expect(lines[1]).toContain('2026-12-18')
    expect(csv).not.toContain('2026-12-17')
  })

  it('全是空行时只输出表头', () => {
    const csv = transformToCsv([
      { date: '2026-12-16', isCycleStart: false },
      { date: '2026-12-17', isCycleStart: false },
    ])
    expect(csv.split('\n')).toHaveLength(1)
  })
})
