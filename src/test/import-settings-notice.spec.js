import {
  buildImportMessage,
  fileCarriesSettings,
} from '../lib/import-export/import-notice'
import { appendSettingsLine } from '../lib/import-export/settings-line'

const CSV = 'date,note\n2026-01-05,第一天'

describe('导入前先说明文件里带着设置快照', () => {
  test('带设置行的文件认得出来', () => {
    // Arrange
    const csv = appendSettingsLine(CSV, { trackingMode: '"track"' })

    // Act & Assert
    expect(fileCarriesSettings(csv)).toBe(true)
  })

  test('纯净 CSV 不算', () => {
    expect(fileCarriesSettings(CSV)).toBe(false)
  })

  test('备注里以 #settings 开头的一行不算（它被引号包着）', () => {
    // Arrange 备注可以换行，导出时整格被一对引号包起来
    const csv = 'date,note\n2026-01-05,"第一行\n#settings 这只是备注"'

    // Act & Assert
    expect(fileCarriesSettings(csv)).toBe(false)
  })

  test('设置行坏了就只当没有，不能让导入当场报错', () => {
    // Arrange
    const csv = `${CSV}\n#settings {不是 json`

    // Act & Assert
    expect(fileCarriesSettings(csv)).toBe(false)
  })

  test('没有预览、没有设置时正文只有一段说明', () => {
    expect(buildImportMessage(['说明', '', ''])).toBe('说明')
  })

  test('三段齐全时按 说明 / 影响面 / 设置提醒 的顺序分段', () => {
    // Act
    const message = buildImportMessage(['说明', '影响面', '设置提醒'])

    // Assert
    expect(message).toBe('说明\n\n影响面\n\n设置提醒')
  })
})
