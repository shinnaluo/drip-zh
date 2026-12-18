import React from 'react'
import { fireEvent, render } from '@testing-library/react-native'

import Temperature from '../components/cycle-day/temperature'
import i18n from '../i18n/i18n'

// 组件只用到 helpers 里的这几个函数，整个替换掉：
// requireActual 会把 realm 拉进来，jest 环境里跑不起来
jest.mock('../components/helpers/cycle-day', () => ({
  formatTemperature: (value) =>
    value === null || value === undefined || value === ''
      ? value
      : Number.parseFloat(String(value)).toFixed(2),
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

describe('Temperature', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  const renderTemperature = (data = { value: null, time: '07:00' }) => {
    const save = jest.fn()
    const screen = render(
      <Temperature data={data} date="2026-12-10" save={save} />
    )
    return { save, screen }
  }

  it('聚焦后直接失焦不写库（预填值只是显示）', () => {
    const { save, screen } = renderTemperature()
    const input = screen.getByTestId('temperatureInput')

    fireEvent(input, 'focus')
    fireEvent(input, 'endEditing')

    expect(save).not.toHaveBeenCalled()
  })

  it('真正改过再失焦才保存', () => {
    const { save, screen } = renderTemperature()
    const input = screen.getByTestId('temperatureInput')

    fireEvent.changeText(input, '36,7')
    fireEvent(input, 'endEditing')

    expect(save).toHaveBeenCalledWith('36.7', 'value')
  })

  it('清空后失焦仍然保存，交给上层当作删除', () => {
    const { save, screen } = renderTemperature({ value: 36.4, time: '07:00' })
    const input = screen.getByTestId('temperatureInput')

    fireEvent.changeText(input, '')
    fireEvent(input, 'endEditing')

    expect(save).toHaveBeenCalledWith('', 'value')
  })
})
