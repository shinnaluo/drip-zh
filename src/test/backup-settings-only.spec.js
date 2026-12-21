// 设置的「全量备份」：没有周期记录时也要能备份/识别/回填设置。
// 以前 autoBackup 一条记录都没有就 return null，手动备份还照弹「已备份」。
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)

const mockWritten = []

jest.mock('@dr.pogodin/react-native-fs', () => ({
  DocumentDirectoryPath: '/docs',
  TemporaryDirectoryPath: '/tmp',
  exists: jest.fn(async () => false),
  mkdir: jest.fn(async () => {}),
  readDir: jest.fn(async () => []),
  writeFile: jest.fn(async (path, content) => {
    mockWritten.push({ path, content })
  }),
  readFile: jest.fn(async () => ''),
  unlink: jest.fn(async () => {}),
  stat: jest.fn(async () => 0),
}))

let mockCycleDays = []

jest.mock('../db', () => ({
  getCycleDaysSortedByDate: () => mockCycleDays,
  mapRealmObjToJsObj: (value) => value,
  getSchema: () => ({
    CycleDay: {
      date: { type: 'string' },
      note: { type: 'object', objectType: 'Note', optional: true },
    },
    Note: { value: 'string' },
  }),
  tryToImportWithDelete: jest.fn(),
  tryToImportWithoutDelete: jest.fn(),
  updateCycleStartsForAllCycleDays: jest.fn(),
}))

import AsyncStorage from '@react-native-async-storage/async-storage'

import * as fs from '@dr.pogodin/react-native-fs'
import {
  autoBackup,
  backupHasRecords,
} from '../components/settings/data-management/backup'
import {
  parseCsvForImportAllowingSettingsOnly,
  parseCsvForImport,
} from '../lib/import-export/import-from-csv'

jest.setTimeout(20000)

const csvWrites = () => mockWritten.filter((file) => file.path.endsWith('.csv'))

const lastCsv = () => csvWrites()[csvWrites().length - 1]

describe('没有周期记录时的设置备份', () => {
  beforeEach(async () => {
    mockWritten.length = 0
    mockCycleDays = []
    jest.clearAllMocks()
    await AsyncStorage.clear()
    await AsyncStorage.setItem('themeMode', '"dark"')
    await AsyncStorage.setItem('trackingMode', '"conceive"')
  })

  test('没有任何周期记录也照样写一份，里面带着全部设置', async () => {
    const result = await autoBackup()

    const csv = lastCsv()
    expect(csv).toBeDefined()
    expect(result.recordCount).toBe(0)
    expect(result.fileName).toMatch(/^drip-data-backup-\d{8}T\d{6}\.csv$/)

    // 表头 + 一行 #settings，没有数据行
    expect(csv.content.split('\n')[0]).toBe('date,note.value')
    expect(csv.content).toContain('#settings ')
    const payload = JSON.parse(
      csv.content.slice(csv.content.indexOf('#settings ') + '#settings '.length)
    )
    expect(payload.version).toBe(1)
    expect(payload.settings.themeMode).toBe('"dark"')
    expect(payload.settings.trackingMode).toBe('"conceive"')
  })

  test('配对的设置 JSON 也要写出来（应用内恢复优先读它）', async () => {
    const result = await autoBackup()

    const settingsFile = mockWritten.find(
      (file) =>
        file.path ===
        `/docs/backups/settings-${result.fileName
          .replace('drip-data-backup-', '')
          .replace('.csv', '')}.json`
    )
    expect(settingsFile).toBeDefined()
    expect(JSON.parse(settingsFile.content).settings.themeMode).toBe('"dark"')
  })

  test('有记录时备份里既有数据行也带着设置', async () => {
    // 只有日期的空行不算记录（记录被删干净后剩下的那种行），
    // 这里给一条真记录，验证的是「有数据时备份带着数据行和设置」
    mockCycleDays = [{ date: '2026-12-01', note: { value: '头疼' } }]

    const result = await autoBackup()

    expect(result.recordCount).toBe(1)
    const csv = lastCsv()
    expect(csv.content).toContain('2026-12-01')
    expect(csv.content).toContain('#settings ')
  })

  test('加密标记与许可标记不进备份（会把开库逻辑带坏 / 替用户同意）', async () => {
    await AsyncStorage.setItem('hasEncryption', 'true')
    await AsyncStorage.setItem('agreedToLicense', 'true')

    await autoBackup()

    const content = lastCsv().content
    expect(content).not.toContain('hasEncryption')
    expect(content).not.toContain('agreedToLicense')
  })
})

describe('只有设置的文件导入时不能被当成坏文件', () => {
  const settingsOnly =
    'date,note.value\n#settings {"version":1,"settings":{"themeMode":"\\"dark\\""}}\n'

  test('识别为「空数据 + 有设置」，而不是抛错', async () => {
    const result = await parseCsvForImportAllowingSettingsOnly(settingsOnly)

    expect(result.isEmpty).toBe(true)
    expect(result.cycleDays).toEqual([])
  })

  test('列名不对的文件仍然要报错，不能被当成「只有设置」放过去', async () => {
    await expect(
      parseCsvForImportAllowingSettingsOnly('foo,bar\n1,2\n')
    ).rejects.toThrow()
  })

  test('普通解析器对该文件依旧报空文件（防止别处误走清空 + 导入）', async () => {
    await expect(parseCsvForImport(settingsOnly)).rejects.toThrow()
  })

  test('有记录的文件走正常解析，isEmpty 为 false', async () => {
    const result = await parseCsvForImportAllowingSettingsOnly(
      'date,note.value\n2026-12-01,\n'
    )

    expect(result.isEmpty).toBe(false)
    expect(result.cycleDays).toHaveLength(1)
  })
})

describe('备份里有没有周期记录', () => {
  const settingsOnlyBody =
    'date,note.value\n#settings {"version":1,"settings":{"themeMode":"\\"dark\\""}}\n'

  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('小文件只有表头和设置行时判为「只有设置」', async () => {
    fs.stat.mockResolvedValue(settingsOnlyBody.length)
    fs.readFile.mockResolvedValue(settingsOnlyBody)

    await expect(
      backupHasRecords({ name: 'a.csv', path: '/docs/a.csv' })
    ).resolves.toBe(false)
  })

  test('小文件里既有表头也有数据行时判为「有记录」', async () => {
    const withData = `date,note.value\n2026-12-01,\n${settingsOnlyBody}`
    fs.stat.mockResolvedValue(withData.length)
    fs.readFile.mockResolvedValue(withData)

    await expect(
      backupHasRecords({ name: 'a.csv', path: '/docs/a.csv' })
    ).resolves.toBe(true)
  })

  test('超过阈值的大文件直接判为「有记录」，不整份读进内存', async () => {
    fs.stat.mockResolvedValue(200 * 1024)

    await expect(
      backupHasRecords({ name: 'a.csv', path: '/docs/a.csv' })
    ).resolves.toBe(true)
    expect(fs.readFile).not.toHaveBeenCalled()
  })

  test('读不出来时按「有记录」处理，不能把确认文案说轻', async () => {
    fs.stat.mockRejectedValue(new Error('boom'))

    await expect(
      backupHasRecords({ name: 'a.csv', path: '/docs/a.csv' })
    ).resolves.toBe(true)
  })
})
