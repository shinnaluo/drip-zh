import fs from 'fs'
import path from 'path'

// 「备份能不能完整带走我所有设置」这件事要有硬保证：
// 1）清单守卫：从源码里扫出所有持久化键，多一个键就必须显式更新这份名单，
//    顺便逼着人想「这个键要不要跟着备份走」；
// 2）往返测试：collectSettings 收全、applyBackupSettings 原样写回。
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)

jest.mock('@dr.pogodin/react-native-fs', () => ({
  DocumentDirectoryPath: '/docs',
  TemporaryDirectoryPath: '/tmp',
  exists: jest.fn(async () => false),
  mkdir: jest.fn(async () => {}),
  readDir: jest.fn(async () => []),
  writeFile: jest.fn(async () => {}),
  readFile: jest.fn(async () => ''),
  unlink: jest.fn(async () => {}),
  stat: jest.fn(async () => 0),
}))

jest.mock('../db', () => ({
  getCycleDaysSortedByDate: () => [],
  mapRealmObjToJsObj: (value) => value,
}))

jest.mock('../local-storage', () => ({
  backupLimitObservable: { value: 3 },
}))

import AsyncStorage from '@react-native-async-storage/async-storage'

import {
  applyBackupSettings,
  collectSettings,
} from '../components/settings/data-management/backup'

const read = (relativePath) =>
  fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8')

// 源码里出现过的全部持久化键：setItem 的第一个参数（可能写在下一行）、
// 注册到 reloadSettings 的键、以及外观那一个常量
function persistedKeysFromSource() {
  const sources = ['local-storage.ts', 'theme.ts'].map(read)
  const keys = new Set()
  sources.forEach((source) => {
    const patterns = [
      /AsyncStorage\.setItem\(\s*'([^']+)'/g,
      /setObvWithInitValue(?:<[^>]*>)?\(\s*'([^']+)'/g,
      /THEME_KEY = '([^']+)'/g,
    ]
    patterns.forEach((pattern) => {
      let match = pattern.exec(source)
      while (match) {
        keys.add(match[1])
        match = pattern.exec(source)
      }
    })
  })
  return Array.from(keys).sort()
}

function excludedKeysFromSource() {
  const source = read('components/settings/data-management/backup.js')
  const match = /SETTINGS_EXCLUDED_KEYS = \[([^\]]+)\]/.exec(source)
  if (!match) throw new Error('backup.js 里找不到 SETTINGS_EXCLUDED_KEYS')
  return Array.from(match[1].matchAll(/'([^']+)'/g))
    .map((item) => item[1])
    .sort()
}

// 当前安装里能改的全部设置。新增设置时这份名单必须同步长一行，
// 不然「备份带不走它」这件事永远不会有人发现。
const EXPECTED_SETTINGS_KEYS = [
  'advanceNoticeDays',
  'agreedToLicense',
  'backupLimit',
  'blurSurface',
  'bottomBarStyle',
  'cervix',
  'desire',
  'disturbance',
  'fertilityTracking',
  'firstDayOfWeek',
  'hasEncryption',
  'isFirstChartView',
  'lh',
  'mood',
  'mucus',
  'note',
  'pageSwitchGesture',
  'pain',
  'periodEnd',
  'periodLength',
  'periodPrediction',
  'periodReminder',
  'periodReminderTime',
  'pregnancy',
  'relockMinutes',
  'sex',
  'swipeBack',
  'tempReminder',
  'tempScale',
  'temperature',
  'themeMode',
  'trackingMode',
  'uiScale',
  'useCervixAsSecondarySymptom',
]

// 这两项不进备份，各有理由：hasEncryption 跟「库是否加密」绑死，
// 恢复回新机等于拿一个不存在的密码去开库；agreedToLicense 是
// 「这台设备同意过许可」的凭据，跟着备份跑等于替用户点了同意
const EXPECTED_EXCLUDED_KEYS = ['agreedToLicense', 'hasEncryption']

describe('设置清单守卫', () => {
  test('源码里的持久化键和登记名单一致（新增设置必须显式登记）', () => {
    expect(persistedKeysFromSource()).toEqual(
      [...EXPECTED_SETTINGS_KEYS].sort()
    )
  })

  test('不进备份的键只有那两个，且理由写在代码里', () => {
    expect(excludedKeysFromSource()).toEqual(EXPECTED_EXCLUDED_KEYS)
    const source = read('components/settings/data-management/backup.js')
    expect(source).toContain('hasEncryption 跟「数据库是否加密」绑定')
    expect(source).toContain('不是设置而是「这台设备上已经同意过许可」的凭据')
  })

  test('除两项之外全部进备份：32 项', () => {
    const covered = EXPECTED_SETTINGS_KEYS.filter(
      (key) => !EXPECTED_EXCLUDED_KEYS.includes(key)
    )
    expect(covered).toHaveLength(32)
  })
})

describe('设置的收集与写回是原样往返', () => {
  const snapshot = {}
  EXPECTED_SETTINGS_KEYS.forEach((key, index) => {
    // 用「看起来像 JSON、又带中文」的值：写回时不能被二次序列化或改写
    snapshot[key] = JSON.stringify({ index, label: `设置${index}` })
  })

  beforeEach(async () => {
    await AsyncStorage.clear()
    await AsyncStorage.multiSet(
      Object.keys(snapshot).map((key) => [key, snapshot[key]])
    )
  })

  test('collectSettings 收全除两项之外的每一项，值一字不改', async () => {
    const settings = await collectSettings()

    expect(Object.keys(settings).sort()).toEqual(
      EXPECTED_SETTINGS_KEYS.filter(
        (key) => !EXPECTED_EXCLUDED_KEYS.includes(key)
      ).sort()
    )
    Object.keys(settings).forEach((key) => {
      expect(settings[key]).toBe(snapshot[key])
    })
  })

  test('写回时 32 项一起写，值仍是原始字符串', async () => {
    const settings = await collectSettings()
    const spy = jest.spyOn(AsyncStorage, 'multiSet')
    // 清掉 beforeEach 铺数据那次调用，只看写回这一下
    spy.mockClear()

    const count = await applyBackupSettings(settings)

    expect(count).toBe(32)
    const pairs = spy.mock.calls[0][0]
    expect(pairs).toHaveLength(32)
    pairs.forEach(([key, value]) => {
      expect(value).toBe(snapshot[key])
    })
    // 写回后重新读一遍，确认落到存储里的就是原值
    const reread = await collectSettings()
    expect(reread).toEqual(settings)
  })

  test('备份里带着加密标记或许可标记也不写回（避免把新机锁死）', async () => {
    const spy = jest.spyOn(AsyncStorage, 'multiSet')
    spy.mockClear()
    const count = await applyBackupSettings({
      hasEncryption: 'true',
      agreedToLicense: 'true',
      themeMode: 'dark',
    })

    expect(count).toBe(1)
    expect(spy.mock.calls[0][0]).toEqual([['themeMode', 'dark']])
  })
})
