import transformToCsv from '../lib/import-export/export-to-csv'
import getColumnNamesForCsv from '../lib/import-export/get-csv-column-names'
import importCsv from '../lib/import-export/import-from-csv'
import i18n from '../i18n/i18n'

// 导出/导入是「换手机」和「清空前兜底」的唯一通道，
// 这里守住两件曾经出过问题的事：备注大小写不能被改写、缺列不能被当成成功。

// 「库里已有的记录」：按日期放，jest.mock 的工厂里直接读
const mockExistingCycleDays = {}

// Realm 在 jest 里跑不起来，只把导出/导入真正用到的那几个函数换成
// 「静态 schema + 空实现」。
jest.mock('../db', () => {
  // 每个版本文件导出 { schema: [模型...], schemaVersion }，取最新一版。
  // Realm 会把 schema 规范化（标量变成 { type }，嵌套对象变成 { objectType }），
  // 这里补上同样的规范化，否则列名推导拿不到 objectType。
  const PRIMITIVES = [
    'bool',
    'int',
    'float',
    'double',
    'string',
    'date',
    'data',
    'list',
    'object',
    'linkingObjects',
  ]
  const normalize = (props) =>
    Object.keys(props).reduce((acc, key) => {
      const value = props[key]
      const rawType = typeof value === 'string' ? value : value && value.type
      if (!rawType) {
        acc[key] = value
      } else if (PRIMITIVES.includes(rawType)) {
        acc[key] = typeof value === 'string' ? { type: rawType } : value
      } else {
        acc[key] = {
          ...(typeof value === 'object' ? value : {}),
          objectType: rawType,
        }
      }
      return acc
    }, {})

  const schemaList = jest.requireActual('../db/schemas').default
  const latest = schemaList[schemaList.length - 1]
  return {
    getSchema: () =>
      latest.schema.reduce((acc, model) => {
        acc[model.name] = normalize(model.properties)
        return acc
      }, {}),
    getCycleDaysSortedByDate: () => [],
    // 「保留现有并导入」要读库里这一天的原记录，缺了两个函数那条路会直接抛
    getCycleDay: (date) => mockExistingCycleDays[date] || null,
    mapRealmObjToJsObj: (obj) => (obj ? JSON.parse(JSON.stringify(obj)) : obj),
    tryToImportWithDelete: jest.fn(),
    tryToImportWithoutDelete: jest.fn(),
    updateCycleStartsForAllCycleDays: jest.fn(),
  }
})

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  getAllKeys: jest.fn(),
  multiGet: jest.fn(),
  multiSet: jest.fn(),
}))

const buildRow = (overrides = {}) => {
  const row = {}
  getColumnNamesForCsv().forEach((column) => {
    row[column] = null
  })
  return { ...row, ...overrides }
}

describe('exportToCsv', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  it('keeps the exact case of a note', () => {
    const csv = transformToCsv([
      buildRow({
        date: '2026-12-01',
        note: { value: 'Headache, took Ibuprofen' },
      }),
    ])
    expect(csv).toContain('Headache, took Ibuprofen')
  })

  it('quotes a note that contains double quotes, so a round trip is无损', async () => {
    const note = '他说"好"然后就走了, 第二天又来了\r\n第二行'
    const csv = transformToCsv([
      buildRow({ date: '2026-12-03', note: { value: note } }),
    ])
    const db = require('../db')
    await importCsv(csv, true)

    const imported = db.tryToImportWithDelete.mock.calls[0][0]
    // csv 解析会把 \r\n 归一成 \n，其余必须逐字一致（引号、逗号、换行都不能丢）
    expect(imported[0].note.value).toBe(note.replace(/\r\n/g, '\n'))
  })

  it('lowercases enum values but not the note', () => {
    const csv = transformToCsv([
      buildRow({
        date: '2026-12-02',
        mucus: { value: 'HIGH' },
        note: { value: 'OK' },
      }),
    ])
    const [, dataLine] = csv.split('\n')
    expect(dataLine).toContain('high')
    expect(dataLine).toContain('OK')
  })
})

describe('importCsv', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  it('refuses a file without the date column', async () => {
    const columns = getColumnNamesForCsv().filter((column) => column !== 'date')
    await expect(importCsv(columns.join(','))).rejects.toThrow(
      i18n.t('sideMenu.settings.data.import.error.missingDate')
    )
  })

  it('refuses a row with a malformed date', async () => {
    const columns = getColumnNamesForCsv()
    const row = columns.map((column) => (column === 'date' ? '2026/12/01' : ''))
    const csv = [columns.join(','), row.join(',')].join('\n')
    await expect(importCsv(csv)).rejects.toThrow(/2026\/12\/01/)
  })
})

describe('importCsv 保留现有并导入时不抹掉文件没带的那几列', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    Object.keys(mockExistingCycleDays).forEach((date) => {
      delete mockExistingCycleDays[date]
    })
  })

  test('文件只带了 date 和备注列：库里的体温要留住', async () => {
    mockExistingCycleDays['2026-12-11'] = {
      date: '2026-12-11',
      temperature: { value: 36.5, exclude: false, time: '06:30' },
    }

    await importCsv('date,note.value\n2026-12-11,新备注\n', false)

    const db = require('../db')
    const [row] = db.tryToImportWithoutDelete.mock.calls[0][0]
    expect(row.note.value).toBe('新备注')
    expect(row.temperature.value).toBe(36.5)
    expect(row.temperature.time).toBe('06:30')
  })

  test('文件里同一天有两行：合并成一条，替换导入不再撞主键', async () => {
    // 两次导出的文件拼在一起时很常见。以前「替换现有并导入」是清库后逐行
    // create，第二行同日期直接撞主键，用户只会看到一句英文 Realm 报错
    const csv =
      'date,note.value,temperature.value\n' +
      '2026-12-13,早上测得早,36.55\n' +
      '2026-12-13,,36.6\n'

    await importCsv(csv, true)

    const db = require('../db')
    const rows = db.tryToImportWithDelete.mock.calls[0][0]
    expect(rows).toHaveLength(1)
    expect(rows[0].date).toBe('2026-12-13')
    expect(rows[0].note.value).toBe('早上测得早')
    expect(rows[0].temperature.value).toBe(36.6)
  })

  test('选了「删除现有并导入」就不补值：以文件为准', async () => {
    mockExistingCycleDays['2026-12-12'] = {
      date: '2026-12-12',
      temperature: { value: 36.5 },
    }

    await importCsv('date,note.value\n2026-12-12,新备注\n', true)

    const db = require('../db')
    const [row] = db.tryToImportWithDelete.mock.calls[0][0]
    expect(row.temperature).toBeUndefined()
  })
})
