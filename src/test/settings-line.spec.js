import {
  appendSettingsLine,
  splitSettingsLine,
} from '../lib/import-export/settings-line'

const CSV = 'date,bleeding.value\n2026-12-01,2\n2026-12-02,2'

describe('settings-line', () => {
  it('appends a settings line that can be read back', () => {
    const withSettings = appendSettingsLine(CSV, { trackingMode: 'avoid' })
    const { csv, settings } = splitSettingsLine(withSettings)

    expect(csv.trim()).toBe(CSV)
    expect(settings).toEqual({ trackingMode: 'avoid' })
  })

  it('returns null settings for an old file without the line', () => {
    const { csv, settings } = splitSettingsLine(CSV)

    expect(settings).toBeNull()
    expect(csv).toBe(CSV)
  })

  it('leaves the csv untouched when there is no settings snapshot', () => {
    expect(appendSettingsLine(CSV, null)).toBe(CSV)
  })

  it('drops a broken settings line instead of failing the import', () => {
    const broken = `${CSV}\n#settings {not json}\n`
    const { csv, settings } = splitSettingsLine(broken)

    expect(settings).toBeNull()
    expect(csv.trim()).toBe(CSV)
  })

  it('ignores a settings snapshot written by a newer format', () => {
    // 版本对不上就只丢设置：按旧结构硬套会把 App 的开关设成乱七八糟的值
    const future = `${CSV}\n#settings {"version":99,"settings":{"trackingMode":"avoid"}}\n`
    const { csv, settings } = splitSettingsLine(future)

    expect(settings).toBeNull()
    expect(csv.trim()).toBe(CSV)
  })

  it('keeps a note line that happens to start with #settings', () => {
    // 备注可以多行：用户真的写了以 #settings 开头的一行，不能被当成设置行删掉
    const csvWithNote =
      'date,note\n2026-12-01,"第一天\n#settings 是我随手写的"\n2026-12-02,ok'
    const { csv, settings } = splitSettingsLine(csvWithNote)

    expect(settings).toBeNull()
    expect(csv).toBe(csvWithNote)
  })

  it('still reads the real settings line after a multi-line note', () => {
    const csvWithNote = 'date,note\n2026-12-01,"第一天\n#settings 是我随手写的"'
    const withSettings = appendSettingsLine(csvWithNote, { themeMode: 'dark' })
    const { csv, settings } = splitSettingsLine(withSettings)

    expect(settings).toEqual({ themeMode: 'dark' })
    expect(csv.trim()).toBe(csvWithNote)
  })
})
