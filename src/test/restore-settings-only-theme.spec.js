import React from 'react'
import { fireEvent, render, screen } from './test-utils'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
jest.mock('../db', () => ({
  getCycleDaysSortedByDate: () => [],
  getDbVersion: () => 0,
}))
// 这份文件只有表头 + 设置行：解析出来 isEmpty=true，
// 恢复时不该调 importCsv（「清空 + 导入」会把现有记录删光）
jest.mock('../lib/import-export/import-from-csv', () => ({
  __esModule: true,
  default: jest.fn(),
  parseCsvForImportAllowingSettingsOnly: jest.fn(async () => ({
    cycleDays: [],
    isEmpty: true,
  })),
}))
jest.mock('../local-storage', () => ({
  hasEncryptionObservable: () => false,
  reloadSettings: jest.fn(),
  saveBackupLimit: jest.fn(),
  BACKUP_LIMIT_OPTIONS: [3, 5, 10],
}))
jest.mock('../theme', () => ({
  loadThemeMode: jest.fn(),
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
jest.mock('../components/settings/data-management/backup', () => ({
  autoBackup: jest.fn(async () => ({ fileName: 'x.csv', recordCount: 0 })),
  backupHasRecords: jest.fn(async () => true),
  backupHasSettings: jest.fn(async () => true),
  getBackupSummary: jest.fn(async () => ({ count: 1, max: 3, bytes: 900 })),
  listBackups: jest.fn(async () => [
    { name: 'drip-data-backup-20261219T120000.csv', path: '/docs/b.csv' },
  ]),
  readBackup: jest.fn(
    async () =>
      'date\n#settings {"version":1,"settings":{"themeMode":"dark","tempScale":"celsius"}}\n'
  ),
  readBackupSettings: jest.fn(async () => null),
  applyBackupSettings: jest.fn(async () => 2),
  pruneBackups: jest.fn(),
  removeBackup: jest.fn(),
}))

const { loadThemeMode } = require('../theme')
const BackupList =
  require('../components/settings/data-management/backup-list').default
const { getDialogs, resetDialogs } = require('../components/common/dialog')

jest.setTimeout(20000)

const pressRestore = async () => {
  render(<BackupList setIsLoading={() => {}} />)
  fireEvent.press(await screen.findByLabelText(/^恢复 .* 的备份$/))
  const confirm = getDialogs().at(-1)
  confirm.buttons.find((button) => button.style === 'destructive').onPress()
  // 等恢复流程跑完（几段 await 之后才弹结果）
  await new Promise((resolve) => setTimeout(resolve, 50))
  return getDialogs().at(-1)
}

describe('恢复「只有设置」的备份时，外观变化要说清', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetDialogs()
  })

  afterEach(() => resetDialogs())

  test('外观跟着备份变了：正文说明重启的原因，并给出重启按钮', async () => {
    // Arrange：恢复前是浅色，恢复后读出来是深色
    loadThemeMode.mockResolvedValueOnce('light').mockResolvedValue('dark')

    // Act
    const dialog = await pressRestore()
    // eslint-disable-next-line no-console
    console.log(
      'DIALOGS',
      JSON.stringify(getDialogs().map((d) => [d.title, d.message]))
    )

    // Assert
    expect(dialog.message).toContain('这份备份里只有设置')
    expect(dialog.message).toContain('外观也随备份换了')
    expect(dialog.buttons.map((button) => button.text)).toContain('重启生效')
  })

  test('外观没变就只说设置，不提重启', async () => {
    loadThemeMode.mockResolvedValue('light')

    const dialog = await pressRestore()

    expect(dialog.message).toContain('这份备份里只有设置')
    expect(dialog.message).not.toContain('重启生效')
    expect(dialog.buttons.map((button) => button.text)).not.toContain(
      '重启生效'
    )
  })
})
