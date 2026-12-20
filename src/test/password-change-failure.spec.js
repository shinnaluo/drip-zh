import React from 'react'
import { fireEvent, render, screen } from './test-utils'
import { act } from '@testing-library/react-native'

jest.mock('../db', () => ({
  changeDbEncryption: jest.fn(),
}))

jest.mock('../local-storage', () => ({
  RELOCK_MINUTES_OPTIONS: [0, 5, 15],
  hasEncryptionObservable: { value: false },
  relockMinutesObservable: { value: 0 },
  saveRelockMinutes: jest.fn(),
}))

// 三个子流程各自要弹备份提醒、输当前密码，这里只留一枚按钮直接触发换密钥，
// 把断言集中在父组件的「失败时到底给了用户什么」
jest.mock('../components/settings/password/create', () => {
  const mockReact = require('react')
  const { Pressable } = require('react-native')
  return {
    __esModule: true,
    default: ({ changeEncryptionAndRestart }) =>
      mockReact.createElement(Pressable, {
        accessibilityRole: 'button',
        accessibilityLabel: 'create-password',
        onPress: () => changeEncryptionAndRestart('newhash'),
      }),
  }
})
jest.mock('../components/settings/password/update', () => ({
  __esModule: true,
  default: () => null,
}))
jest.mock('../components/settings/password/delete', () => ({
  __esModule: true,
  default: () => null,
}))

const { changeDbEncryption } = require('../db')
const { getDialogs, resetDialogs } = require('../components/common/dialog')
const PasswordSetting = require('../components/settings/password').default

jest.setTimeout(20000)

const renderAndPress = async () => {
  render(<PasswordSetting navigate={() => {}} restartApp={jest.fn()} />)
  fireEvent.press(await screen.findByLabelText('create-password'))
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
}

describe('换密钥失败时不能让用户以为密码已经改好', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetDialogs()
  })

  afterEach(() => resetDialogs())

  test('给一条说明 + 一枚「重新启动应用」按钮，而不是静默不动', async () => {
    changeDbEncryption.mockRejectedValueOnce(new Error('ENOSPC'))

    await renderAndPress()

    const dialog = getDialogs().at(-1)
    expect(dialog.title).toBe('密码没有改动成功')
    expect(dialog.message).toContain('没有改动任何数据')
    expect(dialog.buttons.map((button) => button.text)).toEqual([
      '重新启动应用',
    ])
  })

  test('重启按钮真的把应用重启了（连接已关，不重启读不了数据）', async () => {
    const restartApp = jest.fn()
    changeDbEncryption.mockRejectedValueOnce(new Error('ENOSPC'))

    render(<PasswordSetting navigate={() => {}} restartApp={restartApp} />)
    fireEvent.press(await screen.findByLabelText('create-password'))
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))

    getDialogs().at(-1).buttons[0].onPress()

    expect(restartApp).toHaveBeenCalled()
  })

  test('换密钥成功时不弹这个框，照常重启并回首页', async () => {
    const restartApp = jest.fn()
    const navigate = jest.fn()
    changeDbEncryption.mockResolvedValueOnce()

    render(<PasswordSetting navigate={navigate} restartApp={restartApp} />)
    fireEvent.press(await screen.findByLabelText('create-password'))
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))

    expect(changeDbEncryption).toHaveBeenCalledWith('newhash')
    expect(restartApp).toHaveBeenCalled()
    expect(navigate).toHaveBeenCalledWith('Home')
    expect(getDialogs()).toHaveLength(0)
  })
})
