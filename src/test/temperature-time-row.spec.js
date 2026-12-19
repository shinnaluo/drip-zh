import React from 'react'
import { Keyboard } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'

import Temperature from '../components/cycle-day/temperature'
import i18n from '../i18n/i18n'

jest.mock('../components/helpers/cycle-day', () => ({
  formatTemperature: (value) => value,
  getPreviousTemperature: () => '36.50',
  getTemperatureOutOfRangeMessage: () => null,
}))

jest.mock('react-native-modal-datetime-picker', () => 'DateTimePicker')

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  getAllKeys: jest.fn(),
  multiGet: jest.fn(),
  multiSet: jest.fn(),
}))

// 时间这一格只是个入口：以前是可编辑输入框 + onFocus，
// 点下去先弹键盘，而输入法打什么都不会存
describe('体温时间格', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  const renderTemperature = (data) =>
    render(<Temperature data={data} date="2026-12-10" save={jest.fn()} />)

  test('是按钮而不是输入框，并念出已记的时间', () => {
    const screen = renderTemperature({ value: 36.4, time: '07:05' })
    const row = screen.getByTestId('timeInput')

    expect(row.props.accessibilityRole).toBe('button')
    expect(row.props.accessibilityLabel).toContain('07:05')
    expect(screen.queryAllByDisplayValue('07:05')).toHaveLength(0)
  })

  test('没记过时间时显示「未记录」，不显示空白格', () => {
    const screen = renderTemperature({ value: null, time: undefined })
    expect(screen.getByTestId('timeInput')).toBeTruthy()
    expect(screen.getByText('未记录')).toBeTruthy()
  })

  test('点一下打开选择器，并且先收键盘', () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss')
    const screen = renderTemperature({ value: 36.4, time: '07:05' })

    expect(screen.UNSAFE_getByType('DateTimePicker').props.isVisible).toBe(
      false
    )
    fireEvent.press(screen.getByTestId('timeInput'))

    expect(dismiss).toHaveBeenCalled()
    expect(screen.UNSAFE_getByType('DateTimePicker').props.isVisible).toBe(true)
  })
})
