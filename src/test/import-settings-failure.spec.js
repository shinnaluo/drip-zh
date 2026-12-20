import fs from 'fs'
import path from 'path'

// 设置回填失败以前和「文件里没有设置」走同一个 0：
// 导入仍然报「已成功导入」，只是悄悄少了一句「另外恢复了 N 项设置」，
// 用户会以为是这份文件本来就没带设置，于是不去重设那十几项开关。
const source = fs.readFileSync(
  path.join(
    __dirname,
    '..',
    'components/settings/data-management/import-data.js'
  ),
  { encoding: 'utf8' }
)
const zh = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'i18n/zh.json'), {
    encoding: 'utf8',
  })
)

describe('设置回填失败要能和「文件里没有设置」区分开', () => {
  test('restoreSettings 返回带 failed 的对象，不再只返回数字', () => {
    expect(source).toContain('return { count: 0, failed: true }')
    expect(source).toContain('const { count, failed } = await restoreSettings')
  })

  test('导入主路径把失败并入结果提示', () => {
    expect(source).toContain(
      'const { count: restoredSettings, failed: settingsFailed }'
    )
    expect(source).toContain("t('success.settingsApplyFailedWarning')")
  })

  test('只回填设置失败时给错误弹窗，不再报成功', () => {
    expect(source).toContain("t('error.settingsApplyFailed')")
    expect(
      zh['sideMenu.settings.data.import.error.settingsApplyFailed']
    ).toBeTruthy()
    expect(
      zh['sideMenu.settings.data.import.success.settingsApplyFailedWarning']
    ).toBeTruthy()
  })
})

describe('只回填设置这条路：先确认有设置，再写备份', () => {
  const hasSettingsAt = source.indexOf('hasSettings = !!splitSettingsLine')
  const backupAt = source.indexOf('await autoBackup()', hasSettingsAt)

  test('顺序是「判断有无设置」在「自动备份」之前', () => {
    expect(hasSettingsAt).toBeGreaterThan(-1)
    expect(backupAt).toBeGreaterThan(hasSettingsAt)
  })

  test('没有设置就当场报错返回，不留下没用的备份', () => {
    const guard = source.slice(hasSettingsAt, backupAt)
    expect(guard).toContain("t('error.settingsMissing')")
    expect(guard).toContain('return')
  })

  test('两条坏消息用共享的小工具拼，两条路拼法一致', () => {
    const helper = fs.readFileSync(
      path.join(__dirname, '..', 'lib/import-export/backup-warning.js'),
      { encoding: 'utf8' }
    )
    expect(helper).toContain('export function withWarnings(message, warnings)')
    expect(helper).toContain(
      'warnings.filter(Boolean).reduce(appendBackupWarning'
    )
    expect(source).toContain('withWarnings(')
  })
})

describe('从备份恢复这条路同样不能把设置失败说成「没带设置」', () => {
  const list = fs.readFileSync(
    path.join(
      __dirname,
      '..',
      'components/settings/data-management/backup-list.js'
    ),
    { encoding: 'utf8' }
  )

  test('回填抛错要置 settingsFailed，而不是空 catch', () => {
    expect(list).toContain('let settingsFailed = false')
    expect(list).toContain('settingsFailed = true')
    expect(list).not.toContain('// 设置回填失败不影响数据恢复\n      }')
  })

  test('只有设置的备份失败时不再说「已回填 0 项设置」', () => {
    expect(list).toContain("t('restoredSettingsFailed'")
    expect(
      zh['sideMenu.settings.data.backup.restoredSettingsFailed']
    ).toBeTruthy()
    expect(
      zh['sideMenu.settings.data.backup.settingsApplyFailedWarning']
    ).toBeTruthy()
  })
})
