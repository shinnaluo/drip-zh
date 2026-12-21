import { collectNotes, filterNotes, NOTE_SYMPTOMS } from '../lib/note-search'

// 「备注搜索」以前只认 CycleDay.note：写在体温、房事、疼痛里的备注一条都搜不到，
// 只写过这些备注的人还会看到「还没有记过备注」。这里守住两层：
// 1) 各症状里的备注都要被收进来；2) 关键字过滤忽略大小写与首尾空白
describe('collectNotes', () => {
  test('周期备注和各症状里的备注都收进来', () => {
    const notes = collectNotes([
      {
        date: '2026-12-20',
        note: { value: '复查甲状腺' },
        temperature: { value: 36.5, note: '睡得不好' },
        sex: { partner: true, note: '避孕失败' },
        pain: { cramps: true, note: '左下腹抽痛' },
      },
    ])

    expect(notes).toEqual([
      { date: '2026-12-20', symptom: 'note', note: '复查甲状腺' },
      { date: '2026-12-20', symptom: 'temperature', note: '睡得不好' },
      { date: '2026-12-20', symptom: 'sex', note: '避孕失败' },
      { date: '2026-12-20', symptom: 'pain', note: '左下腹抽痛' },
    ])
  })

  test('同一天里周期备注排在各症状备注前面', () => {
    const notes = collectNotes([
      {
        date: '2026-12-19',
        temperature: { note: '体温备注' },
        note: { value: '周期备注' },
      },
    ])
    expect(notes.map((item) => item.symptom)).toEqual(['note', 'temperature'])
  })

  test('空备注、纯空格、没有 note 字段的症状都不算', () => {
    const notes = collectNotes([
      {
        date: '2026-12-18',
        note: { value: '   ' },
        temperature: { value: 36.4, note: '' },
        mucus: { value: 'high', note: '黏液没有 note 字段' },
        bleeding: { value: 2 },
        desire: { value: 3 },
      },
    ])
    expect(notes).toEqual([])
  })

  test('没有记录的日期、没有 note 的日期都安全跳过', () => {
    expect(collectNotes([])).toEqual([])
    expect(collectNotes([{ date: '2026-12-17' }])).toEqual([])
    expect(collectNotes([null, undefined, {}])).toEqual([])
  })

  test('备注字段是脏数据（非字符串）时不当成备注', () => {
    const notes = collectNotes([
      { date: '2026-12-16', temperature: { note: { oops: true } } },
      { date: '2026-12-15', note: { value: 42 } },
    ])
    expect(notes).toEqual([])
  })

  test('NOTE_SYMPTOMS 与 schema 里有 note 字段的症状一致', () => {
    // 黏液 / 宫颈 / 性欲 / 经量的 schema 里没有 note，别把它们加进来
    expect(NOTE_SYMPTOMS).toEqual([
      'temperature',
      'lh',
      'disturbance',
      'sex',
      'pain',
      'mood',
    ])
  })
})

describe('filterNotes', () => {
  const notes = [
    { date: '2026-12-20', symptom: 'note', note: '复查甲状腺 TSH' },
    { date: '2026-12-19', symptom: 'temperature', note: '睡得不好' },
    { date: '2026-12-18', symptom: 'sex', note: '避孕失败' },
  ]

  test('空关键字返回全部', () => {
    expect(filterNotes(notes, '')).toHaveLength(3)
    expect(filterNotes(notes, '   ')).toHaveLength(3)
    expect(filterNotes(notes, undefined)).toHaveLength(3)
  })

  test('匹配中文与英文，忽略大小写', () => {
    expect(filterNotes(notes, '甲状腺').map((item) => item.symptom)).toEqual([
      'note',
    ])
    expect(filterNotes(notes, 'tsh').map((item) => item.symptom)).toEqual([
      'note',
    ])
    expect(filterNotes(notes, ' TSH ').map((item) => item.symptom)).toEqual([
      'note',
    ])
  })

  test('搜不到时返回空数组，不抛错', () => {
    expect(filterNotes(notes, '不存在的词')).toEqual([])
    expect(filterNotes([], '任意')).toEqual([])
  })
})
