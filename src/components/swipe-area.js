import React, { useCallback, useMemo, useRef } from 'react'
import PropTypes from 'prop-types'
import {
  Animated,
  PanResponder,
  StyleSheet,
  useWindowDimensions,
} from 'react-native'

import {
  adjacentTab,
  resolveSwipeIntent,
  shouldCommitSwipe,
} from '../lib/swipe-gesture'

// 横滑层：右滑返回上一页 / 左右滑切 tab。
// 只做「判定 + 跟手感」，真正的动作交给 App 的 goBack / navigateTab。
const SwipeArea = ({
  mode,
  swipeBack,
  canGoBack,
  tabs,
  currentTab,
  onBack,
  onSwitchTab,
  children,
}) => {
  const { width } = useWindowDimensions()
  const translateX = useRef(new Animated.Value(0)).current
  const intent = useRef(null)

  const springBack = useCallback(() => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 0,
      speed: 20,
    }).start()
  }, [translateX])

  const panResponder = useMemo(() => {
    // 「跨轴拦截」档要从竖向列表手里抢横滑，所以用 capture；
    // 其它档只在没被列表接走时才认，避免抢走日历翻月这类手势
    const capture = mode === 'crossAxis'
    const handler = (_evt, gesture) => {
      const next = resolveSwipeIntent({
        dx: gesture.dx,
        dy: gesture.dy,
        x0: gesture.x0,
        width,
        mode,
        swipeBack,
        canGoBack,
        canSwitchTab: Boolean(currentTab),
      })
      if (next) intent.current = next
      return Boolean(next)
    }

    return PanResponder.create({
      onMoveShouldSetPanResponder: capture ? () => false : handler,
      onMoveShouldSetPanResponderCapture: capture ? handler : () => false,
      onPanResponderMove: (_evt, gesture) => {
        // 只给正向位移一点跟手感，反向不回弹过头
        const dx =
          intent.current === 'nextTab'
            ? Math.min(gesture.dx, 0)
            : Math.max(gesture.dx, 0)
        translateX.setValue(dx * 0.35)
      },
      onPanResponderRelease: (_evt, gesture) => {
        const action = intent.current
        intent.current = null
        springBack()
        if (!action) return
        if (!shouldCommitSwipe({ dx: gesture.dx, vx: gesture.vx, width }))
          return
        if (action === 'back') {
          onBack()
          return
        }
        const target = adjacentTab(tabs, currentTab, action)
        if (target) onSwitchTab(target)
      },
      onPanResponderTerminate: () => {
        intent.current = null
        springBack()
      },
      onPanResponderTerminationRequest: () => false,
    })
  }, [
    canGoBack,
    currentTab,
    mode,
    onBack,
    onSwitchTab,
    springBack,
    swipeBack,
    tabs,
    translateX,
    width,
  ])

  return (
    <Animated.View
      style={[styles.area, { transform: [{ translateX }] }]}
      {...panResponder.panHandlers}
    >
      {children}
    </Animated.View>
  )
}

SwipeArea.propTypes = {
  canGoBack: PropTypes.bool,
  children: PropTypes.node,
  currentTab: PropTypes.string,
  mode: PropTypes.string,
  onBack: PropTypes.func.isRequired,
  onSwitchTab: PropTypes.func.isRequired,
  swipeBack: PropTypes.bool,
  tabs: PropTypes.arrayOf(PropTypes.string),
}

const styles = StyleSheet.create({
  area: { flex: 1 },
})

export default SwipeArea
