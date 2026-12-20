import fs from 'fs'
import path from 'path'

import { appendBackupWarning } from '../lib/import-export/backup-warning'

// 这一轮抓的是「界面承诺了安全网，代码里悄悄漏掉」：
// 「设置 → 数据」顶部写着「导入、清空、恢复前都会自动在本机留一份备份」，
// 清空确认框还写着「只保留一份刚自动生成的、用于反悔的备份」。
// 但三处调用都是 catch 掉就不管，删完照样提示成功；
// 清空那条更狠——安全备份失败后紧接着把历史备份全删了，等于一个不剩。
const source = (relativePath) =>
  fs.readFileSync(path.join(__dirname, '..', relativePath), {
    encoding: 'utf8',
  })

const readZh = () =>
  JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'i18n/zh.json'), {
      encoding: 'utf8',
    })
  )

describe('appendBackupWarning', () => {
  test('没有失败时不改动原消息', () => {
    expect(appendBackupWarning('数据已成功导入', '')).toBe('数据已成功导入')
  })

  test('失败时把提醒另起一段接在后面', () => {
    expect(appendBackupWarning('数据已成功导入', '这次没有备份')).toBe(
      '数据已成功导入\n\n这次没有备份'
    )
  })
})

describe('清空数据：备份失败时不能连历史备份一起删', () => {
  const file = 'components/settings/data-management/delete-data.js'
  const text = source(file)

  test('clearBackupsExcept 只在备份成功时才调用', () => {
    // 清库那一支里，安全备份没写成功就一份都不删
    expect(text).toContain(
      'if (!backupFailed) await clearBackupsExcept(safetyBackup)'
    )
    // 空库那一支删的是备份本身，不能再把保留下来的那份当成保留对象
    expect(text).toContain('await clearBackupsExcept(null)')
    // 无条件调用的写法必须绝迹（缩进 6 空格、行首直接是 await）
    expect(/^\s{6}await clearBackupsExcept\(/m.test(text)).toBe(false)
  })

  test('备份失败要记在 backupFailed 上，而不是空 catch', () => {
    expect(text).toContain('let backupFailed = false')
    expect(text).toContain('backupFailed = true')
  })

  test('备份失败时改用弹窗说明，不再只说「已成功删除」', () => {
    expect(text).toContain("t('success.messageWithoutBackup')")
    expect(text).toContain("showToast(t('success.message'))")
  })
})

describe('导入与恢复：备份失败要写在结果提示里', () => {
  test('导入把失败标记传进成功弹窗', () => {
    const text = source('components/settings/data-management/import-data.js')
    expect(text).toContain('backupFailed = true')
    // 顺带把安全备份的文件名传给 importData：删除式导入失败时要指认它
    expect(text).toContain('backupFailed,\n        safetyBackupName')
    // 只断言模块路径与用法：整条 import 字面量会被 import 检查脚本
    // 当成真 import 去解析，而这个 spec 位于 src/test 下，相对路径对不上
    expect(text).toContain('import-export/backup-warning')
    expect(text).toContain('withWarnings(baseMessage, [')
    expect(text).toContain("t('success.backupFailedWarning')")
  })

  test('恢复把失败标记拼进恢复结果', () => {
    const text = source('components/settings/data-management/backup-list.js')
    expect(text).toContain('backupFailed = true')
    expect(text).toContain('withWarnings(baseMessage, [')
    expect(text).toContain("t('backupFailedWarning')")
    // 老的「备份失败不阻断恢复，后面还有确认框兜着」注释已经不成立
    expect(text).not.toContain('后面还有确认框兜着')
  })
})

describe('三条提醒文案都在 zh.json 里', () => {
  test.each([
    'sideMenu.settings.data.delete.success.messageWithoutBackup',
    'sideMenu.settings.data.import.success.backupFailedWarning',
    'sideMenu.settings.data.backup.backupFailedWarning',
  ])('%s 非空', (key) => {
    const zh = readZh()
    expect(typeof zh[key]).toBe('string')
    expect(zh[key].length).toBeGreaterThan(10)
  })
})
