import React from 'react'
import { fireEvent, render } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

// 「备注搜索」只搜当天那条周期备注的话，写在体温/房事/疼痛里的备注
// 在界面上一条也看不到，只写过这些备注的人还会读到「还没有记过备注」。
// 这里按真实页面渲染一遍，钉住两件事：各症状的备注都要出现，关键字要能筛。
const mockDays = [
  {
    date: '2026-12-20',
    note: { value: '复查甲状腺' },
    temperature: { value: 36.5, exclude: false, note: '睡得不好' },
  },
  {
    date: '2026-12-19',
    sex: { partner: true, note: '避孕失败' },
  },
]

jest.mock('../db', () => ({
  getCycleDaysSortedByDate: () => mockDays,
  getDbVersion: () => 7,
}))

import NoteSearch from '../components/note-search'
import i18n from '../i18n/i18n'

const noop = () => {}

const renderScreen = () =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <NoteSearch navigate={noop} setDate={noop} />
    </SafeAreaProvider>
  )

describe('备注搜索把各症状里的备注也列出来', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  test('体温、性生活里的备注都能看到，并标出来自哪一格', () => {
    const screen = renderScreen()

    expect(screen.getByText('睡得不好')).toBeTruthy()
    expect(screen.getByText('避孕失败')).toBeTruthy()
    expect(screen.getByText('复查甲状腺')).toBeTruthy()
    // 症状标签：体温那一条要能看出是「体温」的备注
    expect(screen.getByText('体温')).toBeTruthy()
    expect(screen.getByText('性生活')).toBeTruthy()
  })

  test('共 3 条：周期备注 1 条 + 体温 1 条 + 性生活 1 条', () => {
    const screen = renderScreen()
    expect(screen.getByText('共 3 条，显示前 3 条')).toBeTruthy()
  })

  test('输关键字只留匹配的那条', () => {
    const screen = renderScreen()
    fireEvent.changeText(screen.getByPlaceholderText('输入关键词'), '避孕')

    expect(screen.getByText('避孕失败')).toBeTruthy()
    expect(screen.queryByText('睡得不好')).toBeNull()
    expect(screen.getByText('共 1 条，显示前 1 条')).toBeTruthy()
  })
})
