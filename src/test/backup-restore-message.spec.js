jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
jest.mock('../db', () => ({
  getCycleDaysSortedByDate: () => [],
  getDbVersion: () => 0,
}))
jest.mock('../lib/import-export/import-from-csv', () => jest.fn())
jest.mock('../local-storage', () => ({
  hasEncryptionObservable: () => false,
  reloadSettings: jest.fn(),
  saveBackupLimit: jest.fn(),
  BACKUP_LIMIT_OPTIONS: [3, 5, 10],
}))
jest.mock('../theme', () => ({
  loadThemeMode: jest.fn(async () => 'light'),
  applyThemeMode: jest.fn(),
}))
jest.mock('../notifications/setup-reminders', () => ({
  refreshReminders: jest.fn(),
}))
jest.mock('@dr.pogodin/react-native-fs', () => ({
  TemporaryDirectoryPath: '/tmp',
  exists: jest.fn(async () => false),
  readFile: jest.fn(async () => ''),
  writeFile: jest.fn(),
  unlink: jest.fn(),
}))
jest.mock('@react-native-documents/picker', () => ({
  saveDocuments: jest.fn(),
}))

// 备份层整层换成假的：这个用例只关心「确认框说了什么」，
// 不需要真的读磁盘、也不用碰 Realm
jest.mock('../components/settings/data-management/backup', () => ({
  autoBackup: jest.fn(),
  backupHasRecords: jest.fn(async () => true),
  backupHasSettings: jest.fn(),
  getBackupSummary: jest.fn(),
  listBackups: jest.fn(),
  readBackup: jest.fn(async () => 'date,note'),
  readBackupSettings: jest.fn(async () => null),
  applyBackupSettings: jest.fn(async () => 0),
  pruneBackups: jest.fn(),
  removeBackup: jest.fn(),
}))

import React from 'react'
import BackupList from '../components/settings/data-management/backup-list'
import { getDialogs, resetDialogs } from '../components/common/dialog'
import { fireEvent, render, screen } from './test-utils'
import * as mockBackup from '../components/settings/data-management/backup'

jest.setTimeout(20000)

// 每次渲染前把备份层调成「有一份备份」
const arrangeOneBackup = ({ hasSettings, hasRecords = true }) => {
  mockBackup.listBackups.mockResolvedValue([
    { name: 'drip-data-backup-20261219T120000.csv', path: '/docs/b.csv' },
  ])
  mockBackup.getBackupSummary.mockResolvedValue({
    count: 1,
    max: 3,
    bytes: 2048,
  })
  mockBackup.backupHasSettings.mockResolvedValue(hasSettings)
  mockBackup.backupHasRecords.mockResolvedValue(hasRecords)
}

const openRestoreDialog = async () => {
  render(<BackupList setIsLoading={() => {}} />)
  const row = await screen.findByLabelText(/^恢复 .* 的备份$/)
  fireEvent.press(row)
  return getDialogs()
}

describe('恢复备份的确认框', () => {
  afterEach(() => {
    resetDialogs()
    jest.clearAllMocks()
  })

  test('备份带设置时，点「恢复」之前就说明设置也会被换回去', async () => {
    // Arrange
    arrangeOneBackup({ hasSettings: true })

    // Act
    const dialogs = await openRestoreDialog()

    // Assert
    expect(dialogs).toHaveLength(1)
    expect(dialogs[0].message).toContain('这份备份还带着设置快照')
  })

  test('只有设置的备份：确认框说明记录不受影响，不再说「覆盖全部数据」', async () => {
    // Arrange
    arrangeOneBackup({ hasSettings: true, hasRecords: false })

    // Act
    const dialogs = await openRestoreDialog()

    // Assert
    expect(dialogs).toHaveLength(1)
    expect(dialogs[0].message).toContain('周期记录不会被改动')
    expect(dialogs[0].message).not.toContain('覆盖当前全部数据')
  })

  test('老备份不带设置时不提设置，免得说了却没发生', async () => {
    // Arrange
    arrangeOneBackup({ hasSettings: false })

    // Act
    const dialogs = await openRestoreDialog()

    // Assert
    expect(dialogs).toHaveLength(1)
    expect(dialogs[0].message).not.toContain('设置快照')
  })
})
