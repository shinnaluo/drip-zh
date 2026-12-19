import { Keyboard } from 'react-native'
import { act, renderHook } from '@testing-library/react-native'

import { useKeyboardVisible } from '../common/use-keyboard-visible'

// 键盘事件靠原生模块发，测试里直接抓住两个回调自己触发
const listeners = {}
const removers = []

beforeEach(() => {
  Object.keys(listeners).forEach((key) => delete listeners[key])
  removers.length = 0
  jest.spyOn(Keyboard, 'addListener').mockImplementation((event, callback) => {
    listeners[event] = callback
    const remove = jest.fn()
    removers.push(remove)
    return { remove }
  })
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('底部胶囊栏在键盘期间让位', () => {
  test('键盘弹出前可见，弹出后隐藏，收起后回来', () => {
    const { result } = renderHook(() => useKeyboardVisible())

    expect(result.current).toBe(false)

    act(() => listeners.keyboardDidShow())
    expect(result.current).toBe(true)

    act(() => listeners.keyboardDidHide())
    expect(result.current).toBe(false)
  })

  test('卸载时把两个监听都摘掉，避免页面来回切以后重复累积', () => {
    const { unmount } = renderHook(() => useKeyboardVisible())

    expect(Object.keys(listeners).sort()).toEqual([
      'keyboardDidHide',
      'keyboardDidShow',
    ])

    unmount()

    removers.forEach((remove) => expect(remove).toHaveBeenCalledTimes(1))
  })
})
