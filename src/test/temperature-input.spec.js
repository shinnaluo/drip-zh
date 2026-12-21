import fs from 'fs'
import path from 'path'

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

  // 「保存」按钮和输入框在同一个 keyboardShouldPersistTaps="handled" 的
  // ScrollView 里，点它不会让输入框失焦，onEndEditing 不会触发。
  // 只挂失焦保存时，打完数字直接点保存 = 上层拿旧值 = 判定没改过 = 静默丢数据
  it('打完数字还没失焦，也要把值交给上层', () => {
    const { save, screen } = renderTemperature({ value: null, time: '07:00' })
    const input = screen.getByTestId('temperatureInput')

    fireEvent.changeText(input, '36,7')

    expect(save).toHaveBeenCalledWith('36.7', 'value')
  })

  it('中间态不吞字符：小数点和 0 开头都能打进去', () => {
    const { save, screen } = renderTemperature({ value: null, time: '07:00' })
    const input = screen.getByTestId('temperatureInput')

    fireEvent.changeText(input, '36.')
    expect(screen.getByTestId('temperatureInput').props.value).toBe('36.')

    fireEvent.changeText(input, '.5')
    expect(screen.getByTestId('temperatureInput').props.value).toBe('.5')

    fireEvent.changeText(input, '0')
    expect(screen.getByTestId('temperatureInput').props.value).toBe('0')
    expect(save).toHaveBeenCalledWith('0', 'value')
  })

  it('不像温度的内容照旧挡住，不交给上层', () => {
    const { save, screen } = renderTemperature({ value: 36.4, time: '07:00' })
    const input = screen.getByTestId('temperatureInput')

    fireEvent.changeText(input, '36.5.5')
    fireEvent.changeText(input, 'abc')

    expect(save).not.toHaveBeenCalled()
    expect(screen.getByTestId('temperatureInput').props.value).toBe('36.40')
  })

  test('保存按钮不抢焦点这条链路别再退回「只在失焦时保存」', () => {
    const formSource = fs.readFileSync(
      path.join(
        __dirname,
        '..',
        'components',
        'cycle-day',
        'symptom-edit-form.tsx'
      ),
      'utf8'
    )
    const temperatureSource = fs.readFileSync(
      path.join(__dirname, '..', 'components', 'cycle-day', 'temperature.js'),
      'utf8'
    )
    // 表单的 ScrollView 仍在「点按钮不收起键盘」模式下
    expect(formSource).toContain('keyboardShouldPersistTaps="handled"')
    // 输入变化时就交值，而不是只等 onEndEditing
    expect(temperatureSource).toContain("save(formattedValue, 'value')")
  })
})
