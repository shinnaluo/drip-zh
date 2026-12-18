import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react-native'

import {
  DialogHost,
  dismissDialog,
  showDialog,
} from '../components/common/dialog'

describe('应用内弹窗', () => {
  afterEach(() => act(() => dismissDialog()))

  test('标题、正文、按钮都渲染出来，点按钮关闭', () => {
    render(<DialogHost />)

    act(() => showDialog('已保存到本机', '文件已写入你选择的文件夹。'))

    expect(screen.getByText('已保存到本机')).toBeTruthy()
    expect(screen.getByText('文件已写入你选择的文件夹。')).toBeTruthy()

    fireEvent.press(screen.getByText('好的'))
    expect(screen.queryByText('已保存到本机')).toBeNull()
  })

  test('两个按钮时取消和确认同时在场', () => {
    render(<DialogHost />)

    act(() =>
      showDialog('删除这条记录？', '删了就找不回来了。', [
        { text: '删除', onPress: () => {} },
        { text: '取消', style: 'cancel' },
      ])
    )

    expect(screen.getByText('取消')).toBeTruthy()
    expect(screen.getByText('删除')).toBeTruthy()
  })

  test('点按钮先关自己再执行，允许连续弹下一层', () => {
    const next = jest.fn()
    render(<DialogHost />)

    act(() =>
      showDialog('第一层', '正文', [
        {
          text: '继续',
          onPress: () => {
            next()
            showDialog('第二层', '下一个问题')
          },
        },
      ])
    )

    fireEvent.press(screen.getByText('继续'))
    expect(next).toHaveBeenCalled()
    expect(screen.getByText('第二层')).toBeTruthy()
  })
})
