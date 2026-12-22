import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, BackHandler, StyleSheet, View } from 'react-native'
import PropTypes from 'prop-types'
import { LocalDate } from '@js-joda/core'

import Header from './header'
import Menu from './menu'
import { viewsList } from './views'
import { pages } from './pages'
import { isTabTarget } from '../lib/nav-target'

import { useNotifications } from '../notifications/use-notifications'
import { useShortcuts } from '../common/use-shortcuts'
import { DialogHost } from './common/dialog'
import UiScale from './common/ui-scale'
import SwipeArea from './swipe-area'
import useObservable from '../common/use-observable'
import {
  pageSwitchGestureObservable,
  swipeBackObservable,
} from '../local-storage'
import { useToday } from '../common/use-today'
import { useKeyboardVisible } from '../common/use-keyboard-visible'
import { advanceSelectedDate } from '../common/advance-today'

// 底栏 tab 的顺序（左滑/右滑切 tab 用），与 pages 里的 isInMenu 保持一致
const TAB_ORDER = pages
  .filter((page) => page.isInMenu)
  .map((page) => page.component)

// 这两页自己要用横滑：日历左右滑翻月、图表左右滑看数据点。
// 在它们身上再抢横滑会把手势吃掉，所以整页不接管
const SWIPE_EXCLUDED_PAGES = ['Calendar', 'Chart']

const App = ({ restartApp }) => {
  const [date, setDate] = useState(LocalDate.now().toString())
  const [currentPage, setCurrentPage] = useState('Home')
  // 返回栈：以前返回只看 pages 里的 parent 映射，
  // 从日历点进某天详情，返回会被扔回首页而不是日历
  const [history, setHistory] = useState([])
  const currentPageRef = useRef(currentPage)
  currentPageRef.current = currentPage
  const pageFade = useRef(new Animated.Value(1)).current
  // 键盘弹出时窗口会被 adjustResize 压矮，底部胶囊栏会被顶到键盘上沿，
  // 挡在正在输入的输入框下面；这段时间让它让位
  const isKeyboardVisible = useKeyboardVisible()
  const pageSwitchGesture = useObservable(
    pageSwitchGestureObservable,
    'crossAxis'
  )
  const swipeBack = useObservable(swipeBackObservable, true)

  // 跨零点：页面上的「今天」标记各页都接了 useToday，但这里选中的 date 以前
  // 一直停在打开应用那天，第二天点「记录体温」会写进昨天
  const todayString = useToday()
  const lastToday = useRef(todayString)
  useEffect(() => {
    const previousToday = lastToday.current
    lastToday.current = todayString
    if (previousToday === todayString) return
    setDate((current) =>
      advanceSelectedDate(current, previousToday, todayString)
    )
  }, [todayString])

  useEffect(() => {
    pageFade.setValue(0)
    Animated.timing(pageFade, {
      toValue: 1,
      duration: 160,
      useNativeDriver: true,
    }).start()
  }, [pageFade, currentPage])
  // 进下一级页面：把当前页压栈
  const navigate = useCallback((next) => {
    if (next === currentPageRef.current) return
    setHistory((stack) => [...stack, currentPageRef.current])
    setCurrentPage(next)
  }, [])

  // 底栏切 tab：栈清空，返回直接回首页
  const navigateTab = useCallback((next) => {
    setHistory([])
    setCurrentPage(next)
  }, [])

  // 顶栏 Logo / 抽屉菜单：点到 tab 就按「切 tab」处理（清空返回栈），
  // 点到子页才压栈。以前统一压栈，从设置页点 Logo 回首页后按返回又回设置页
  const navigateFromHeader = useCallback(
    (next) => {
      if (isTabTarget(pages, next)) {
        navigateTab(next)
      } else {
        navigate(next)
      }
    },
    [navigate, navigateTab]
  )

  const goBack = useCallback(() => {
    if (history.length > 0) {
      const previous = history[history.length - 1]
      setHistory((stack) => stack.slice(0, -1))
      setCurrentPage(previous)
      return true
    }

    if (currentPage === 'Home') {
      BackHandler.exitApp()
    } else {
      // 栈是空的（例如从通知直接进来的页面）时回落到 parent 映射；
      // TemperatureEditView 等别名页面不在 pages 里，找不到就回首页，
      // 否则解构 undefined 会直接崩掉
      const page = pages.find((p) => p.component === currentPage)
      setCurrentPage(page && page.parent ? page.parent : 'Home')
    }

    return true
  }, [currentPage, history])

  // 依赖 currentPage：之前没有依赖数组，每次渲染都要拆装一次原生监听
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      goBack
    )
    return () => backHandler.remove()
  }, [goBack])

  useNotifications({ navigate, setDate })
  // 桌面长按图标的快捷方式（记体温 / 来月经了 / 今日概览）
  useShortcuts({ navigate, setDate })

  const Page = viewsList[currentPage]
  const isCycleDayAlias =
    currentPage === 'CycleDay' || currentPage === 'TemperatureEditView'
  const pageKey = isCycleDayAlias ? currentPage : 'page'
  const isTemperatureEditView = currentPage === 'TemperatureEditView'
  const headerProps = { navigate: navigateFromHeader }
  const pageProps = {
    date,
    setDate,
    isTemperatureEditView,
    navigate,
  }

  const swipeAllowed = !SWIPE_EXCLUDED_PAGES.includes(currentPage)

  return (
    <UiScale>
      <View style={styles.container}>
        <Header {...headerProps} />
        <SwipeArea
          mode={swipeAllowed ? pageSwitchGesture : 'off'}
          swipeBack={swipeAllowed && swipeBack}
          canGoBack={history.length > 0}
          tabs={swipeAllowed ? TAB_ORDER : []}
          currentTab={swipeAllowed ? currentPage : null}
          onBack={goBack}
          onSwitchTab={navigateTab}
        >
          <Animated.View style={[styles.page, { opacity: pageFade }]}>
            {/* views.js 里 CycleDay 与 TemperatureEditView 指向同一个组件。
            不换 key 时 React 认成同类型复用，从通知点「记录体温」不会重挂，
            温度盒子也就不展开。所以只在这两个别名之间换 key，
            其余页面统一用固定 key，避免无谓的重挂 */}
            <Page key={pageKey} {...pageProps} restartApp={restartApp} />
          </Animated.View>
        </SwipeArea>
        {!isKeyboardVisible && (
          <Menu currentPage={currentPage} navigate={navigateTab} />
        )}
        {/* 应用内自绘弹窗：原生 Alert 改不了样式，统一挂在这里 */}
        <DialogHost />
      </View>
    </UiScale>
  )
}

App.propTypes = {
  restartApp: PropTypes.func,
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
})

export default App
