import { mergeMissingColumns } from '../lib/import-export/merge-missing-columns'

// 「保留现有并导入」的合并规则：
// - 文件里**整列都没有**的项：保留库里的原值（老版本导出的 CSV 少几列，
//   从前会把那几列在文件覆盖到的每一天上一起清空）
// - 文件里有这一列、但单元格是空的：按空处理（文件明确说了「这天没有」）
// - 库里这一天本来就没有记录：文件说什么就是什么
const ALL_COLUMNS = [
  'date',
  'temperature.value',
  'temperature.time',
  'note.value',
  'bleeding.value',
]

describe('mergeMissingColumns', () => {
  test('文件里没带的列保留库里的原值', () => {
    const merged = mergeMissingColumns({
      row: { date: '2026-12-05', note: { value: '复查' } },
      existing: {
        date: '2026-12-05',
        temperature: { value: 36.5, time: '06:30' },
        note: { value: '旧备注' },
      },
      presentColumns: ['date', 'note.value'],
      allColumns: ALL_COLUMNS,
    })

    // 备注列文件里带了，按文件的写
    expect(merged.note.value).toBe('复查')
    // 体温两列文件里没有，原值要留住
    expect(merged.temperature.value).toBe(36.5)
    expect(merged.temperature.time).toBe('06:30')
  })

  test('整个对象都没出现在文件里时，按原值整块补回来', () => {
    const merged = mergeMissingColumns({
      row: { date: '2026-12-06', note: { value: '' } },
      existing: {
        date: '2026-12-06',
        bleeding: { value: 3 },
      },
      presentColumns: ['date', 'note.value'],
      allColumns: ALL_COLUMNS,
    })

    expect(merged.bleeding).toEqual({ value: 3 })
    // 文件里带了的空单元格仍然按空写
    expect(merged.note.value).toBe('')
  })

  test('库里这天没记录时原样返回，不做任何补值', () => {
    const row = { date: '2026-12-07' }
    expect(
      mergeMissingColumns({
        row,
        existing: null,
        presentColumns: ['date'],
        allColumns: ALL_COLUMNS,
      })
    ).toBe(row)
  })

  test('库里本来就是空的项不会凭空造出一个空对象', () => {
    const merged = mergeMissingColumns({
      row: { date: '2026-12-08' },
      existing: { date: '2026-12-08', note: { value: '只有备注' } },
      presentColumns: ['date', 'note.value'],
      allColumns: ALL_COLUMNS,
    })

    expect(merged).not.toHaveProperty('temperature')
    expect(merged).not.toHaveProperty('bleeding')
  })

  test('presentColumns 传数组也认，且不修改解析出来的那一行', () => {
    const row = { date: '2026-12-09', note: { value: 'a' } }
    const merged = mergeMissingColumns({
      row,
      existing: { date: '2026-12-09', temperature: { value: 36.4 } },
      presentColumns: ['date', 'note.value'],
      allColumns: ALL_COLUMNS,
    })

    expect(merged.temperature.value).toBe(36.4)
    expect(row).toEqual({ date: '2026-12-09', note: { value: 'a' } })
  })

  test('全部列都在文件里时，合并结果和文件一致', () => {
    const row = { date: '2026-12-10', note: { value: '新' } }
    const merged = mergeMissingColumns({
      row,
      existing: { date: '2026-12-10', note: { value: '旧' } },
      presentColumns: new Set(ALL_COLUMNS),
      allColumns: ALL_COLUMNS,
    })

    expect(merged).toEqual(row)
  })
})
