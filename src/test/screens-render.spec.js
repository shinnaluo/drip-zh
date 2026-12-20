// 逐页真渲染一遍：备份列表那次「整份文件忘了 export default」把「设置 → 数据」
// 变成整页「出错了」，而 tsc / eslint / 构建 / 其它单测全都发现不了。
// 这里把每个页面按真实依赖 mock 后渲染一次，页面级崩溃当场变红。
jest.mock('../components/helpers/general', () => ({
  showToast: jest.fn(),
  showToastAfterImport: jest.fn(),
}))
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
jest.mock('@ptomasroos/react-native-multi-slider', () => {
  const { View } = require('react-native')
  return { __esModule: true, default: () => <View /> }
})
jest.mock('react-native-simple-toast', () => ({ show: jest.fn(), SHORT: 1 }))
jest.mock('react-native-share', () => ({ default: { open: jest.fn() } }))
jest.mock('react-native-notify-kit', () =>
  require('react-native-notify-kit/jest-mock')
)
jest.mock('@dr.pogodin/react-native-fs', () => ({
  TemporaryDirectoryPath: '/tmp',
  DocumentDirectoryPath: '/docs',
  copyFile: jest.fn(),
  readFile: jest.fn(async () => ''),
  writeFile: jest.fn(),
  exists: jest.fn(async () => false),
  readDir: jest.fn(async () => []),
  unlink: jest.fn(),
  mkdir: jest.fn(),
  moveFile: jest.fn(),
  stat: jest.fn(async () => ({ mtime: 0, size: 0 })),
}))
jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(),
  saveDocuments: jest.fn(),
  types: { csv: 'text/csv' },
  isErrorWithCode: () => false,
}))

import React from 'react'
import { render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

// db 是 Realm：这里用一个「什么都能调、永远返回空数组」的替身，
// 让页面能跑完首次渲染，而不至于去连真实数据库
jest.mock(
  '../db',
  () =>
    new Proxy(
      {},
      {
        get: () => jest.fn(() => []),
      }
    )
)
jest.mock('../local-storage', () => {
  const actual = jest.requireActual('../local-storage')
  return {
    ...actual,
    // 只把落盘动作变成空操作，Observable / 选项常量都用真的
    initializeSettings: jest.fn(async () => {}),
    reloadSettings: jest.fn(async () => {}),
    saveTrackingCategory: jest.fn(),
    saveTempReminder: jest.fn(),
    savePeriodReminder: jest.fn(),
    savePeriodReminderTime: jest.fn(),
    savePeriodPrediction: jest.fn(),
    saveBackupLimit: jest.fn(),
    saveAdvanceNoticeDays: jest.fn(),
    saveUseCervixAsSecondarySymptom: jest.fn(),
    saveFirstDayOfWeek: jest.fn(),
    saveRelockMinutes: jest.fn(),
    saveTrackingMode: jest.fn(),
    savePregnancy: jest.fn(),
    saveFertilityTrackingEnabled: jest.fn(),
    saveTempScale: jest.fn(),
  }
})
jest.mock('../theme', () => ({
  loadThemeMode: jest.fn(async () => 'light'),
  applyThemeMode: jest.fn(),
}))
jest.mock('../notifications/setup-reminders', () => ({
  refreshReminders: jest.fn(),
}))

import { viewsList } from '../components/views'

const noop = () => {}

describe('每个页面都能渲染', () => {
  Object.entries(viewsList).forEach(([name, Screen]) => {
    test(name, () => {
      const { toJSON } = render(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 47, left: 0, right: 0, bottom: 34 },
          }}
        >
          <Screen
            navigate={noop}
            setDate={noop}
            date="2026-12-18"
            restartApp={noop}
            closePasswordConfirmation={noop}
            openPasswordConfirmation={noop}
            isPasswordConfirmationOpen={false}
            setIsLoading={noop}
          />
        </SafeAreaProvider>
      )
      expect(toJSON()).toBeTruthy()
    })
  })
})

// 设置首页和「外观」页有大标题，而「数据」「提醒」「密码」三页直接是卡片，
// 进页面后连自己点进了哪一栏都看不出来。这里钉住三页都有页面级标题
describe('设置子页都有页面级标题', () => {
  const renderScreen = (name) => {
    const Screen = viewsList[name]
    return render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}
      >
        <Screen
          navigate={noop}
          setDate={noop}
          date="2026-12-18"
          restartApp={noop}
          closePasswordConfirmation={noop}
          openPasswordConfirmation={noop}
          isPasswordConfirmationOpen={false}
          setIsLoading={noop}
        />
      </SafeAreaProvider>
    )
  }

  test.each([
    ['DataManagement', '数据'],
    ['Reminders', '提醒'],
    ['Password', '密码'],
  ])('%s 有「%s」标题', (name, title) => {
    const { getByText } = renderScreen(name)
    expect(getByText(title)).toBeTruthy()
  })
})
