import { useEffect, useState } from 'react'
import { Keyboard } from 'react-native'

/**
 * 键盘是否正弹着。
 *
 * AndroidManifest 里是 adjustResize：键盘一出现，窗口就矮一截，
 * 而底部那枚悬浮胶囊栏是流内视图（不是绝对定位），于是会被顶到键盘上沿，
 * 正好骑在用户正在输入的那一段上面 —— 备注搜索（autoFocus）、
 * 症状备注、体温输入都能看到：键盘上多出一条导航栏，白占 70 多像素。
 *
 * 这里让底栏在键盘期间让位，键盘收起再回来。
 */
export const useKeyboardVisible = (): boolean => {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () =>
      setIsKeyboardVisible(true)
    )
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () =>
      setIsKeyboardVisible(false)
    )

    return () => {
      showSubscription.remove()
      hideSubscription.remove()
    }
  }, [])

  return isKeyboardVisible
}
