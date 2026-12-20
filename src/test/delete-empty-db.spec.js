import fs from 'fs'
import path from 'path'

// 「删除应用数据」在库里没有任何记录时曾经删得比承诺更多：
// 因为没有记录就不会写安全备份，`clearBackupsExcept(null)` 于是把
// 历史备份一份不剩地删掉——而那里面可能有 2.0.18 起唯一能单独
// 恢复设置的「只含设置」备份。确认框却写着「只保留一份刚自动生成的」。
const source = fs.readFileSync(
  path.join(
    __dirname,
    '..',
    'components/settings/data-management/delete-data.js'
  ),
  { encoding: 'utf8' }
)
const zh = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'i18n/zh.json'), {
    encoding: 'utf8',
  })
)

describe('空库时清空数据不能连历史备份一起删', () => {
  test('先记下「这次到底清没清库」', () => {
    expect(source).toContain('const cleared = !isDbEmpty()')
  })

  test('只有真的清过库才裁剪备份，且安全备份失败时一份都不删', () => {
    expect(source).toContain(
      'if (cleared && !backupFailed) await clearBackupsExcept('
    )
    expect(/^\s{6}await clearBackupsExcept\(/m.test(source)).toBe(false)
  })

  test('空库时的结果提示不再说「应用数据已成功删除」', () => {
    expect(source).toContain("t('success.messageOnlyExportedFile')")
    expect(
      zh['sideMenu.settings.data.delete.success.messageOnlyExportedFile']
    ).toBeTruthy()
  })
})

describe('空库时的确认框文案要跟实际动作一致', () => {
  test('说明改用「备份全部保留」的版本', () => {
    expect(source).toContain("empty ? t('dialog.messageNoRecords')")
    const message = zh['sideMenu.settings.data.delete.dialog.messageNoRecords']
    expect(message).toContain('全部保留')
  })

  test('按钮不再写「永久删除应用数据」', () => {
    expect(source).toContain("empty ? t('dialog.confirmNoRecords')")
    expect(
      zh['sideMenu.settings.data.delete.dialog.confirmNoRecords']
    ).toBeTruthy()
  })

  test('空库且没有导出文件时仍然拦住，不假装删了什么', () => {
    expect(source).toContain("return alertError(t('error.noData'))")
  })
})
