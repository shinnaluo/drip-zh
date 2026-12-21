import dedupeRowsByDate from '../lib/import-export/dedupe-rows-by-date'

// 同一份 CSV 里同一个日期出现多行：两次导出拼接、Excel 复制粘贴、
// 手工补记忘了删旧行都会产生。以前「替换现有并导入」会在第二行撞主键，
// 弹一句英文 Realm 报错、整次导入作废。
describe('dedupeRowsByDate', () => {
  it('同一天多行合并成一行，位置按第一次出现', () => {
    const rows = [
      { date: '2026-12-01', note: { value: 'a' } },
      { date: '2026-12-02', note: { value: 'b' } },
      { date: '2026-12-01', note: { value: 'c' } },
    ]

    const result = dedupeRowsByDate(rows)

    expect(result.map((row) => row.date)).toEqual(['2026-12-01', '2026-12-02'])
    expect(result[0].note.value).toBe('c')
  })

  it('后面那行空着的字段不会把前面已有的值抹掉', () => {
    const rows = [
      { date: '2026-12-03', temperature: { value: 36.55, note: null } },
      { date: '2026-12-03', temperature: { value: null, note: '睡得不好' } },
    ]

    const [merged] = dedupeRowsByDate(rows)

    expect(merged.temperature.value).toBe(36.55)
    expect(merged.temperature.note).toBe('睡得不好')
  })

  it('嵌套对象按字段合并，后面的非空值覆盖前面的', () => {
    const rows = [
      { date: '2026-12-04', bleeding: { value: 3, exclude: false } },
      { date: '2026-12-04', bleeding: { value: 5 } },
    ]

    const [merged] = dedupeRowsByDate(rows)

    expect(merged.bleeding.value).toBe(5)
    expect(merged.bleeding.exclude).toBe(false)
  })

  it('不就地修改调用方传进来的行', () => {
    const first = { date: '2026-12-05', note: { value: '原始' } }
    const second = { date: '2026-12-05', note: { value: '后来' } }

    dedupeRowsByDate([first, second])

    expect(first.note.value).toBe('原始')
    expect(second.note.value).toBe('后来')
  })

  it('日期不同的行原样保留，没有日期的行也不吞掉', () => {
    const rows = [
      { date: '2026-12-06' },
      { date: '2026-12-07' },
      { note: { value: '缺日期' } },
    ]

    expect(dedupeRowsByDate(rows)).toHaveLength(3)
  })

  it('三行同一天时全部合并到第一行', () => {
    const rows = [
      { date: '2026-12-08', mood: { value: 1 } },
      { date: '2026-12-08', pain: { value: 2 } },
      { date: '2026-12-08', sex: { value: 3 } },
    ]

    const result = dedupeRowsByDate(rows)

    expect(result).toHaveLength(1)
    expect(result[0].mood.value).toBe(1)
    expect(result[0].pain.value).toBe(2)
    expect(result[0].sex.value).toBe(3)
  })
})
