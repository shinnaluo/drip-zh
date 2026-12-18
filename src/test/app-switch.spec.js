import React from 'react'
import { Switch } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'

import AppSwitch from '../components/common/app-switch'
import { Colors } from '../styles'

// 开关曾经用青绿轨道色（图表数据序列的色），整个 App 只有这一处不是 accent，
// 与右侧的分段选择、按钮看着不像一套。这里守住「开关走主色」。
describe('AppSwitch', () => {
  test('打开时的轨道色是主色', () => {
    const { UNSAFE_getByType } = render(
      <AppSwitch onToggle={() => {}} text="体温提醒" value={true} />
    )
    expect(UNSAFE_getByType(Switch).props.trackColor.true).toBe(Colors.accent)
  })

  test('禁用时无障碍状态同步', () => {
    const { UNSAFE_getByType } = render(
      <AppSwitch onToggle={() => {}} text="体温提醒" value={false} disabled />
    )
    expect(UNSAFE_getByType(Switch).props.accessibilityState).toEqual({
      checked: false,
      disabled: true,
    })
  })

  test('点说明文字也能切换，不只是右侧开关', () => {
    const onToggle = jest.fn()
    const { getByText } = render(
      <AppSwitch onToggle={onToggle} text="体温提醒" value={false} />
    )
    fireEvent.press(getByText('体温提醒'))
    expect(onToggle).toHaveBeenCalledWith(true)
  })

  test('禁用时点文字不触发切换', () => {
    const onToggle = jest.fn()
    const { getByText } = render(
      <AppSwitch onToggle={onToggle} text="体温提醒" value={false} disabled />
    )
    fireEvent.press(getByText('体温提醒'))
    expect(onToggle).not.toHaveBeenCalled()
  })
})
