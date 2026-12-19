import React from 'react'

jest.mock('react-native-simple-toast', () => ({
  __esModule: true,
  default: { show: jest.fn(), SHORT: 0, LONG: 1 },
}))

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  getAllKeys: jest.fn(),
}))

// Realm 在 node 里加载不了原生模块：数据库层整层换成空壳
jest.mock('../db', () => new Proxy({}, { get: () => jest.fn() }))

// 只关心「删除这条症状」这条链路，把落库那一步换成假的
jest.mock('../components/helpers/cycle-day', () => {
  const actual = jest.requireActual('../components/helpers/cycle-day')
  return {
    ...actual,
    save: {
      ...actual.save,
      mood: jest.fn(),
    },
  }
})

import { SafeAreaProvider } from 'react-native-safe-area-context'
import { fireEvent, render, screen } from './test-utils'
import { SymptomEditView } from '../components/cycle-day/symptom-edit-view'
import { save } from '../components/helpers/cycle-day'
import { getDialogs, resetDialogs } from '../components/common/dialog'

jest.setTimeout(20000)

// 编辑框外面是带安全区的弹层，测试里给一组固定 inset
const renderInModal = (ui) =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      {ui}
    </SafeAreaProvider>
  )

const MOOD_DATA = {
  happy: null,
  sad: null,
  stressed: null,
  balanced: true,
  fine: null,
  anxious: null,
  note: '加班',
}

describe('删除一条症状记录', () => {
  beforeEach(() => {
    resetDialogs()
    save.mood.mockClear()
  })

  test('这天没记录时根本不给「删除」按钮', () => {
    // Arrange / Act
    renderInModal(
      <SymptomEditView
        date="2026-12-19"
        symptom="mood"
        symptomData={null}
        onClose={jest.fn()}
      />
    )

    // Assert：只剩「保存」，避免点了「删除」还提示「症状数据已删除」
    expect(screen.getByText('保存')).toBeTruthy()
    expect(screen.queryByText('删除')).toBeNull()
  })

  test('有记录时点「删除」先问一句，确认之后才真删', () => {
    // Arrange
    const onClose = jest.fn()
    renderInModal(
      <SymptomEditView
        date="2026-12-19"
        symptom="mood"
        symptomData={MOOD_DATA}
        onClose={onClose}
      />
    )

    // Act：点删除
    fireEvent.press(screen.getByText('删除'))

    // Assert：还没落库，先弹确认
    expect(save.mood).not.toHaveBeenCalled()
    const [dialog] = getDialogs()
    expect(dialog.title).toBe('删除这条记录？')
    expect(dialog.message).toContain('情绪')

    // Act：确认删除
    const confirm = dialog.buttons.find(
      (button) => button.text === '删除' && button.style === 'destructive'
    )
    expect(confirm).toBeTruthy()
    confirm.onPress()

    // Assert：第三个参数 true 才是删除
    expect(save.mood).toHaveBeenCalledTimes(1)
    expect(save.mood.mock.calls[0][2]).toBe(true)
    expect(onClose).toHaveBeenCalled()
  })
})
