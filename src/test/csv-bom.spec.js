const fs = require('fs')
const path = require('path')

const { withUtf8Bom, UTF8_BOM } = require('../lib/import-export/csv-bom')
const { splitSettingsLine } = require('../lib/import-export/settings-line')

const readSource = (...segments) =>
  fs.readFileSync(path.join(__dirname, '..', ...segments), 'utf8')

describe('withUtf8Bom', () => {
  it('给普通 CSV 前置一个 BOM', () => {
    const result = withUtf8Bom('date,note\n2026-01-01,肚子有点疼\n')

    expect(result.startsWith(UTF8_BOM)).toBe(true)
    expect(result.slice(1)).toBe('date,note\n2026-01-01,肚子有点疼\n')
  })

  it('已经有 BOM 就不再重复加', () => {
    const once = withUtf8Bom('date,note\n')

    expect(withUtf8Bom(once)).toBe(once)
    expect(withUtf8Bom(once).match(/\ufeff/g)).toHaveLength(1)
  })

  it('空内容只留 BOM，不会把 undefined 写成字符串', () => {
    expect(withUtf8Bom('')).toBe(UTF8_BOM)
    expect(withUtf8Bom(null)).toBe('')
    expect(withUtf8Bom(undefined)).toBe('')
  })

  it('加 BOM 之后，文件末尾那行设置还能被摘出来', () => {
    const csv = 'date,note\n2026-01-01,ok\n'
    const settings = { periodReminder: { enabled: true } }
    const withLine = `${csv}#settings ${JSON.stringify({
      version: 1,
      settings,
    })}\n`

    const parsed = splitSettingsLine(withUtf8Bom(withLine))

    // BOM 必须留在数据里（Excel 要靠它），但不能妨碍设置行的识别
    expect(parsed.csv.startsWith(UTF8_BOM)).toBe(true)
    expect(parsed.csv).not.toContain('#settings ')
    expect(parsed.settings).toEqual(settings)
  })
})

describe('导出落盘都带 BOM', () => {
  it('「导出数据」写临时文件时包一层 withUtf8Bom', () => {
    const source = readSource(
      'components',
      'settings',
      'data-management',
      'export-data.js'
    )

    // 只匹配到模块名，别把相对路径整个写进来（导入检查脚本会当成真 import）
    expect(source).toMatch(/import \{ withUtf8Bom \} from '[^']*csv-bom'/)
    expect(source).toContain(
      'await fs.writeFile(path, withUtf8Bom(payload.csv))'
    )
    // 裸写 csv 的老写法必须消失，否则分享出去的文件仍是乱码
    expect(source).not.toMatch(/writeFile\(path,\s*payload\.csv\)/)
  })

  it('「备份导出到本地」同样包一层', () => {
    const source = readSource(
      'components',
      'settings',
      'data-management',
      'backup-list.js'
    )

    expect(source).toContain('withUtf8Bom(content)')
    expect(source).not.toMatch(/writeFile\(path,\s*content,\s*'utf8'\)/)
  })
})
