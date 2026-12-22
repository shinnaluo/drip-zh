import React, { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, View, useWindowDimensions } from 'react-native'

import { uiScaleObservable } from '../../local-storage'

// 界面缩放（80%–110%）
//
// 为什么不用「改字号令牌」：`Sizes` / `Spacing` 是模块加载时就算好的一批常量，
// 想靠改它们生效必须重启，而且散落在各页面 StyleSheet.create 里的值已经定型。
// 这里改成整块缩放：先把容器按 1/scale 缩小排版，再对整块 transform 放大，
// 字号、间距、圆角等比一起变，任何页面都不用改，改完立刻生效。
const UiScale = ({ children }) => {
  const [scale, setScale] = useState(uiScaleObservable.value)
  const { width, height } = useWindowDimensions()

  useEffect(() => {
    const unsubscribe = uiScaleObservable((value) => setScale(value))
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [])

  if (!scale || scale === 1) return children

  return (
    <View style={styles.viewport}>
      <View
        style={[
          styles.canvas,
          {
            width: width / scale,
            height: height / scale,
            transform: [{ scale }],
          },
        ]}
      >
        {children}
      </View>
    </View>
  )
}

UiScale.propTypes = {
  children: PropTypes.node.isRequired,
}

const styles = StyleSheet.create({
  canvas: {
    position: 'absolute',
    left: 0,
    top: 0,
    // 缩放锚点必须是左上角，否则放大后整块会往右下漂
    transformOrigin: 'left top',
  },
  viewport: {
    flex: 1,
    overflow: 'hidden',
  },
})

export default UiScale
