import fs from 'fs'
import path from 'path'
import { formatStampOf } from '../lib/import-export/backup-retention'

const read = (p) =>
  fs.readFileSync(path.join(__dirname, '..', p), { encoding: 'utf8' })
const zh = JSON.parse(read('i18n/zh.json'))
const BACKUP = 'sideMenu.settings.data.backup'
const IMPORT = 'sideMenu.settings.data.import'

describe('formatStampOf：一处实现，列表和失败提示共用', () => {
  test('新文件名（带秒）只显示到分钟', () => {
    expect(formatStampOf('drip-data-backup-20261208T093015.csv')).toBe(
      '2026-12-08 09:30'
    )
  })

  test('老文件名（到分钟）照样认', () => {
    expect(formatStampOf('drip-data-backup-20261208T0930.csv')).toBe(
      '2026-12-08 09:30'
    )
  })

  test('认不出来的名字原样返回，不抛错', () => {
    expect(formatStampOf('whatever.csv')).toBe('whatever.csv')
    expect(formatStampOf()).toBe('')
  })
})

describe('恢复失败：不能只说「恢复失败」，库可能已经空了', () => {
  const text = read('components/settings/data-management/backup-list.js')

  test('先记下安全备份的文件名', () => {
    expect(text).toContain('safetyBackupName = (await autoBackup()).fileName')
    expect(text).toContain('let safetyBackupName = null')
  })

  test('只在真的走「清空 + 导入」时才提示数据可能已被清空', () => {
    expect(text).toContain('let dataReplaced = false')
    expect(text).toContain('dataReplaced = true')
    // 只有设置的那份不走 importCsv，也就不该吓唬用户
    expect(text).toContain('if (!isEmpty) {')
  })

  test('有安全备份就把时间点指出来，没有则说明没有退路', () => {
    expect(text).toContain("t('errorWithBackup'")
    expect(text).toContain("t('errorNoBackup'")
    expect(zh[`${BACKUP}.errorWithBackup`]).toContain('{{name}}')
    expect(zh[`${BACKUP}.errorWithBackup`]).toContain('可能已经被清空')
    expect(zh[`${BACKUP}.errorNoBackup`]).toContain('没有副本可退回')
  })
})

describe('导入失败：选「删除现有并导入」时不能说「没有更改任何数据」', () => {
  const text = read('components/settings/data-management/import-data.js')

  test('安全备份的文件名一路传到 importData', () => {
    expect(text).toContain('safetyBackupName = (await autoBackup()).fileName')
    expect(text).toContain('safetyBackupName')
    expect(text).toContain('safetyBackupName = null')
  })

  test('删除式导入失败改用两条专用提示', () => {
    expect(text).toContain("t('error.noDataImportedAfterDelete'")
    expect(text).toContain("t('error.noDataImportedAfterDeleteNoBackup'")
    expect(text).toContain('formatStampOf(safetyBackupName)')
  })

  test('两种提示都写清原有数据可能已清空、以及退路在哪', () => {
    const withBackup = zh[`${IMPORT}.error.noDataImportedAfterDelete`]
    expect(withBackup).toContain('{{name}}')
    expect(withBackup).toContain('已经被清空')
    expect(withBackup).toContain('自动备份')
    const noBackup = zh[`${IMPORT}.error.noDataImportedAfterDeleteNoBackup`]
    expect(noBackup).toContain('没有副本可退回')
  })

  test('非删除式导入仍走原来的「没有更改任何数据」提示', () => {
    expect(text).toContain("t('error.noDataImported', { message })")
  })
})
