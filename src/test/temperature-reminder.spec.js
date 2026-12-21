import React from 'react'
import { render, fireEvent } from '@testing-library/react-native'

import TemperatureReminder from '../components/settings/reminders/temperature-reminder'
import '../i18n/i18n'

// 体温提醒曾经只能「关掉再打开」才能改时间，打开时还要重新过一遍通知权限；
// 经期提醒早就有可点的时间行。这里守住「已启用时能看到并可修改时间」。
const mockSaveTempReminder = jest.fn()

// 组件现在还要问一句「今天记过体温没有」，Realm 在测试环境加载不了，按 Proxy 兜底
jest.mock('../db', () => new Proxy({}, { get: () => jest.fn() }))

jest.mock('../local-storage', () => ({
  saveTempReminder: (...args) => mockSaveTempReminder(...args),
  tempReminderObservable: { value: { enabled: true, time: '06:30' } },
  temperatureTrackingCategoryObservable: { value: true },
}))

jest.mock('../../node_modules/react-native-modal-datetime-picker', () => {
  const RN = require('react')
  return function MockPicker(props) {
    if (!props.isVisible) return null
    return RN.createElement('Picker', {
      testID: 'time-picker',
      onConfirm: () => props.onConfirm(new Date(2026, 0, 1, 6, 0, 0)),
    })
  }
})

describe('TemperatureReminder', () => {
  test('已启用时有一条可点的提醒时间', () => {
    const { getByLabelText } = render(
      <TemperatureReminder requestPermission={() => Promise.resolve(true)} />
    )
    expect(getByLabelText('提醒时间 06:30，点按修改')).toBeTruthy()
  })

  test('点时间行能打开选择器并保存新时间', () => {
    const { getByLabelText, getByTestId } = render(
      <TemperatureReminder requestPermission={() => Promise.resolve(true)} />
    )
    fireEvent.press(getByLabelText('提醒时间 06:30，点按修改'))
    fireEvent(getByTestId('time-picker'), 'confirm')
    expect(mockSaveTempReminder).toHaveBeenCalledWith({
      time: '06:00',
      enabled: true,
    })
  })
})
