import { useEffect } from 'react'
import { Linking } from 'react-native'
import { LocalDate } from '@js-joda/core'

// 桌面长按图标的快捷方式：清单里声明的是 dripzh://shortcut/<key>，
// 系统把这条 URL 交给 MainActivity，React Native 再通过 Linking 递上来
// （冷启动走 getInitialURL，App already running 时走 'url' 事件）。
export const SHORTCUT_PREFIX = 'dripzh://shortcut/'

// 纯函数：把 URL 翻译成「去哪个页面」，不碰 React 也不碰导航
export const resolveShortcut = (url) => {
  if (typeof url !== 'string' || !url.startsWith(SHORTCUT_PREFIX)) return null
  const key = url.slice(SHORTCUT_PREFIX.length).split(/[?#]/)[0]
  if (key === 'temperature')
    return { page: 'TemperatureEditView', useToday: true }
  if (key === 'period') return { page: 'CycleDay', useToday: true }
  if (key === 'home') return { page: 'Home' }
  return null
}

export const useShortcuts = ({ navigate, setDate }) => {
  useEffect(() => {
    const handle = (url) => {
      const target = resolveShortcut(url)
      if (!target) return
      // 体温与经期都是「今天」的记录，日期先对齐到今天：
      // 否则上次停在别的日期时，从「记体温」进来会写到那一天去
      if (target.useToday) setDate(LocalDate.now().toString())
      navigate(target.page)
    }

    Linking.getInitialURL()
      .then((url) => handle(url))
      .catch(() => {})

    const subscription = Linking.addEventListener('url', ({ url }) =>
      handle(url)
    )
    return () => subscription.remove()
  }, [navigate, setDate])
}

export default useShortcuts
