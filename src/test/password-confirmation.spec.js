import React from 'react'
import { act, fireEvent, render, screen } from './test-utils'

import ConfirmWithPassword from '../components/settings/common/confirm-with-password'
import EnterNewPassword from '../components/settings/password/enter-new-password'

import { openDb } from '../db'
import { getDialogs, resetDialogs } from '../components/common/dialog'

jest.mock('../db', () => ({
  openDb: jest.fn(),
}))

const mockedOpenDb = openDb

// 首条用例要等 i18n 初始化，冷启动会顶到默认 5 秒
jest.setTimeout(30000)

const flushPromises = () => act(() => new Promise((r) => setTimeout(r, 0)))

const typePassword = (text: string) =>
  fireEvent.changeText(screen.getByPlaceholderText('在此输入密码'), text)

describe('「先输当前密码」这一步不能输错也放行', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetDialogs()
  })

  afterEach(() => act(() => resetDialogs()))

  test('openDb 返回 false（密钥不对）时报密码不正确，不进入下一步', async () => {
    mockedOpenDb.mockResolvedValue(false)
    const onSuccess = jest.fn()
    render(<ConfirmWithPassword onSuccess={onSuccess} onCancel={() => {}} />)

    typePassword('随便输一个')
    await act(async () => {
      fireEvent.press(screen.getByText('确认继续'))
      await flushPromises()
    })

    expect(mockedOpenDb).toHaveBeenCalledTimes(1)
    expect(onSuccess).not.toHaveBeenCalled()
    expect(getDialogs().at(-1).title).toBe('密码不正确')
  })

  test('openDb 抛异常时同样拦下', async () => {
    mockedOpenDb.mockRejectedValue(new Error('decryption failed'))
    const onSuccess = jest.fn()
    render(<ConfirmWithPassword onSuccess={onSuccess} onCancel={() => {}} />)

    typePassword('随便输一个')
    await act(async () => {
      fireEvent.press(screen.getByText('确认继续'))
      await flushPromises()
    })

    expect(onSuccess).not.toHaveBeenCalled()
    expect(getDialogs().at(-1).title).toBe('密码不正确')
  })

  test('密码正确才继续', async () => {
    mockedOpenDb.mockResolvedValue(true)
    const onSuccess = jest.fn()
    render(<ConfirmWithPassword onSuccess={onSuccess} onCancel={() => {}} />)

    typePassword('正确的密码')
    await act(async () => {
      fireEvent.press(screen.getByText('确认继续'))
      await flushPromises()
    })

    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(getDialogs()).toHaveLength(0)
  })

  test('「取消」标成 cancel：弹窗里它和「重试」不是一个重量', async () => {
    mockedOpenDb.mockResolvedValue(false)
    render(<ConfirmWithPassword onSuccess={() => {}} onCancel={() => {}} />)

    typePassword('错的')
    await act(async () => {
      fireEvent.press(screen.getByText('确认继续'))
      await flushPromises()
    })

    const cancel = getDialogs()
      .at(-1)
      .buttons?.find((button) => button.text === '取消')

    expect(cancel?.style).toBe('cancel')
  })
})

describe('设置新密码时的红字跟着输入走', () => {
  test('两次不一致出现红字，改对之后立刻消失', () => {
    render(
      <EnterNewPassword
        changeEncryptionAndRestart={() => {}}
        onCancel={() => {}}
      />
    )

    fireEvent.changeText(
      screen.getByPlaceholderText('请输入新密码'),
      'abcd1234'
    )
    fireEvent.changeText(
      screen.getByPlaceholderText('请再次输入密码'),
      'abcd1235'
    )
    fireEvent.press(screen.getByText('保存密码'))

    expect(screen.getByText('两次输入的密码不一致')).toBeTruthy()

    fireEvent.changeText(
      screen.getByPlaceholderText('请再次输入密码'),
      'abcd1234'
    )

    expect(screen.queryByText('两次输入的密码不一致')).toBeNull()
  })

  test('走到这一步也能退出：按取消回到上一步', () => {
    const onCancel = jest.fn()
    render(
      <EnterNewPassword
        changeEncryptionAndRestart={() => {}}
        onCancel={onCancel}
      />
    )

    fireEvent.press(screen.getByText('取消'))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
