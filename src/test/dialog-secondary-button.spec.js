import fs from 'fs'
import path from 'path'

import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react-native'

// 只观察弹窗给的 variant：真实 Button 会把 variant 画成背景色/描边/文字色，
// 断言那一层要连颜色令牌一起较真，这里只验证「次要按钮没被当成主按钮」
jest.mock('../components/common/button', () => {
  const react = require('react')
  const { Text } = require('react-native')
  const MockButton = ({ children, variant, onPress }) =>
    react.createElement(
      Text,
      { onPress, testID: `dialog-button-${variant}` },
      children
    )
  return { __esModule: true, default: MockButton }
})

import {
  DialogHost,
  dismissDialog,
  showDialog,
} from '../components/common/dialog'

// 「快速记录」误记后的确认框：撤销（描边次要） + 好的（主操作）
const showUndoDialog = (onUndo) =>
  showDialog('快速记录', '已经记下：今天来月经了', [
    { text: '撤销', style: 'secondary', onPress: onUndo },
    { text: '好的' },
  ])

describe('弹窗的描边次要按钮', () => {
  afterEach(() => act(() => dismissDialog()))

  test('撤销是描边次要按钮，好的才是主按钮', () => {
    render(React.createElement(DialogHost))
    act(() => showUndoDialog(jest.fn()))

    // 以前弹窗只认 default/cancel/destructive，写 'secondary' 会被当成 default，
    // 两枚按钮都是粉色实心主按钮，撤销比主操作还抢眼
    expect(screen.getByTestId('dialog-button-secondary')).toBeTruthy()
    expect(screen.getByTestId('dialog-button-primary')).toBeTruthy()
    expect(screen.getAllByTestId('dialog-button-primary')).toHaveLength(1)
  })

  test('次要按钮不是取消：点背景只关弹窗，不会替用户撤销', () => {
    const onUndo = jest.fn()
    render(React.createElement(DialogHost))
    act(() => showUndoDialog(onUndo))

    fireEvent.press(screen.getByTestId('dialog-backdrop'))

    expect(onUndo).not.toHaveBeenCalled()
    expect(screen.queryByText('已经记下：今天来月经了')).toBeNull()
  })

  test('弹窗类型里声明了 secondary，别又缩回三种', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'components', 'common', 'dialog.tsx'),
      'utf8'
    )
    expect(source).toContain(
      "style?: 'default' | 'cancel' | 'destructive' | 'secondary'"
    )
    // 只有 cancel 该被排到末尾；secondary 是动作按钮，不该跟着 cancel 走
    expect(source).not.toContain("button.style === 'secondary' ? 'cancel'")
  })
})
