import { resolveShortcut } from '../common/use-shortcuts'
import { buildImportPreview } from '../lib/import-export/import-preview'

describe('桌面快捷方式', () => {
  test('三条快捷方式各自落到对应页面', () => {
    // 体温也带 useToday：上次停在别的日期时，从「记体温」进来不能写到那一天去
    expect(resolveShortcut('dripzh://shortcut/temperature')).toEqual({
      page: 'TemperatureEditView',
      useToday: true,
    })
    expect(resolveShortcut('dripzh://shortcut/period')).toEqual({
      page: 'CycleDay',
      useToday: true,
    })
    expect(resolveShortcut('dripzh://shortcut/home')).toEqual({ page: 'Home' })
  })

  test('别家的 URL 与未知键一律不理', () => {
    expect(resolveShortcut('https://example.com')).toBeNull()
    expect(resolveShortcut('dripzh://shortcut/unknown')).toBeNull()
    expect(resolveShortcut(null)).toBeNull()
    expect(resolveShortcut(undefined)).toBeNull()
  })

  test('带查询串也能认出来', () => {
    expect(
      resolveShortcut('dripzh://shortcut/temperature?from=shortcut')
    ).toEqual({ page: 'TemperatureEditView', useToday: true })
  })
})

describe('导入预览', () => {
  test('区分新增与覆盖，并给出日期范围', () => {
    const preview = buildImportPreview(
      ['2026-01-05', '2026-01-03', '2026-01-03', '2026-02-01'],
      ['2026-01-03']
    )
    expect(preview).toEqual({
      total: 3,
      added: 2,
      replaced: 1,
      first: '2026-01-03',
      last: '2026-02-01',
    })
  })

  test('空文件不炸', () => {
    expect(buildImportPreview([], ['2026-01-03'])).toEqual({
      total: 0,
      added: 0,
      replaced: 0,
      first: '',
      last: '',
    })
  })
})
