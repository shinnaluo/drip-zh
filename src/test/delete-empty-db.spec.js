import fs from 'fs'
import path from 'path'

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
const KEY = 'sideMenu.settings.data.delete'

// 这一段历史：先是因为 `if (!isDbEmpty())` 跳过安全备份却仍清光备份，
// 空库时会丢掉唯一能单独恢复设置的备份；后来才发现整条路径判断的
// `${DocumentDirectoryPath}/drip-data` 根本没有代码去写，
// 空库用户永远只会看到「没有可删除的数据」。
describe('空库时「删除应用数据」只删历史备份，并且说清楚', () => {
  test('先算 cleared，再决定要不要清库和写安全备份', () => {
    expect(source).toContain('const cleared = !isDbEmpty()')
    expect(source).toContain('if (cleared) {')
  })

  test('清过库才留一份安全备份，且裁剪要等备份成功', () => {
    expect(source).toContain(
      'if (!backupFailed) await clearBackupsExcept(safetyBackup)'
    )
    expect(source).toContain('safetyBackup = (await autoBackup()).fileName')
  })

  test('没有记录时删的是备份本身', () => {
    expect(source).toContain('await clearBackupsExcept(null)')
    expect(source).toContain("t('success.messageBackupsOnly')")
    expect(zh[`${KEY}.success.messageBackupsOnly`]).toBeTruthy()
  })

  test('数据没清就不再说「应用数据已成功删除」', () => {
    // 「已成功删除」这句 Toast 只能在真清过库的那一支出现
    expect(source).toContain(
      "} else {\n        showToast(t('success.message'))"
    )
  })
})

describe('空库删除的入口判断不再依赖不存在的导出文件', () => {
  test('幽灵路径已经拿掉', () => {
    expect(source).not.toContain('exportedFilePath')
    expect(source).not.toContain('deleteExportedFile')
    expect(source).toContain('listBackups')
  })

  test('没有备份可删时仍然如实说「没有可删除的数据」', () => {
    expect(source).toContain(
      "if (!backupCount) return alertError(t('error.noData'))"
    )
    expect(zh[`${KEY}.error.noData`]).toBeTruthy()
  })

  test('确认框写清份数与不可恢复，按钮不写「永久删除应用数据」', () => {
    expect(source).toContain(
      "t('dialog.messageNoRecords', { count: backupCount })"
    )
    const message = zh[`${KEY}.dialog.messageNoRecords`]
    expect(message).toContain('{{count}}')
    expect(message).toContain('无法恢复')
    expect(zh[`${KEY}.dialog.confirmNoRecords`]).toBeTruthy()
    expect(zh[`${KEY}.dialog.confirmNoRecords`]).not.toBe(
      zh[`${KEY}.dialog.confirm`]
    )
  })

  test('列不出备份时按「没有」处理，不摆出危险按钮', () => {
    expect(source).toContain('backupCount = 0')
  })
})
